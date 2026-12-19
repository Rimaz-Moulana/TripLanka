import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma.js';
import { metadataCache } from '../../common/cache.js';
import { NotFoundError } from '../../common/errors.js';

export class MetadataService {
  private async recordVersionAndAudit(params: {
    tx: Prisma.TransactionClient;
    actorId: string;
    entityType: string;
    entityKey: string;
    action: string;
    version: number;
    status: string;
    snapshot: unknown;
    oldValue?: unknown;
    reason?: string;
  }) {
    await params.tx.metadataVersion.create({
      data: {
        entityType: params.entityType,
        entityKey: params.entityKey,
        version: params.version,
        status: params.status,
        snapshot: params.snapshot as Prisma.InputJsonValue,
        publishedBy: params.actorId,
        notes: params.reason ?? null,
      },
    });
    await params.tx.metadataAuditLog.create({
      data: {
        actorId: params.actorId,
        entityType: params.entityType,
        entityKey: params.entityKey,
        action: params.action,
        oldValue: (params.oldValue ?? null) as Prisma.InputJsonValue,
        newValue: params.snapshot as Prisma.InputJsonValue,
        reason: params.reason ?? null,
      },
    });
  }

  // --- Bootstrap / Runtime Config (permission-aware & cached) ---
  async getBootstrapRuntime(userRoles: string[], userPermissions: string[]) {
    const isSuperAdmin = userRoles.includes('SUPER_ADMIN');

    const [modules, menus, settings] = await Promise.all([
      prisma.module.findMany({
        orderBy: { sortOrder: 'asc' },
        include: { fields: { where: { isVisible: true }, orderBy: { sortOrder: 'asc' } } },
      }),
      prisma.menuDefinition.findMany({
        where: { isVisible: true, status: 'PUBLISHED' },
        orderBy: { sortOrder: 'asc' },
      }),
      prisma.systemSetting.findMany({
        where: { status: 'PUBLISHED' },
      }),
    ]);

    const enabledModuleSet = new Set(modules.filter((m) => m.isEnabled).map((m) => m.key));

    const filteredMenus = menus.filter((m) => {
      if (m.moduleKey && !enabledModuleSet.has(m.moduleKey) && !isSuperAdmin) {
        return false;
      }
      if (isSuperAdmin) return true;
      const allowedRoles = Array.isArray(m.allowedRoles) ? (m.allowedRoles as string[]) : [];
      if (allowedRoles.length > 0 && !allowedRoles.some((r) => userRoles.includes(r))) {
        return false;
      }
      if (m.requiredPermission && !userPermissions.includes(m.requiredPermission)) {
        return false;
      }
      return true;
    });

    const settingsMap: Record<string, unknown> = {};
    for (const s of settings) {
      settingsMap[s.key] = s.value;
    }

    return {
      modules: modules.map((m) => ({
        key: m.key,
        name: m.name,
        category: m.category,
        icon: m.icon,
        isEnabled: m.isEnabled,
        fields: m.fields,
      })),
      menus: filteredMenus,
      settings: settingsMap,
    };
  }

  // --- Modules & Fields ---
  async listModules() {
    return prisma.module.findMany({
      orderBy: { sortOrder: 'asc' },
      include: { fields: { orderBy: { sortOrder: 'asc' } } },
    });
  }

  async upsertModule(
    input: {
      key: string;
      name: string;
      description?: string;
      category: string;
      icon?: string;
      isEnabled: boolean;
      sortOrder: number;
      config: Record<string, unknown>;
    },
    actorId: string,
  ) {
    const existing = await prisma.module.findUnique({ where: { key: input.key } });
    const result = await prisma.$transaction(async (tx) => {
      const nextVersion = (existing?.version ?? 0) + 1;
      const mod = await tx.module.upsert({
        where: { key: input.key },
        update: {
          name: input.name,
          description: input.description ?? null,
          category: input.category,
          icon: input.icon ?? null,
          isEnabled: input.isEnabled,
          sortOrder: input.sortOrder,
          config: input.config as Prisma.InputJsonValue,
          version: nextVersion,
        },
        create: {
          key: input.key,
          name: input.name,
          description: input.description ?? null,
          category: input.category,
          icon: input.icon ?? null,
          isEnabled: input.isEnabled,
          sortOrder: input.sortOrder,
          config: input.config as Prisma.InputJsonValue,
          status: 'PUBLISHED',
          version: 1,
        },
      });
      await this.recordVersionAndAudit({
        tx,
        actorId,
        entityType: 'module',
        entityKey: mod.key,
        action: existing ? 'UPDATE' : 'CREATE',
        version: mod.version,
        status: mod.status,
        snapshot: mod,
        oldValue: existing,
      });
      return mod;
    });
    metadataCache.invalidate('module:');
    return result;
  }

  async toggleModule(key: string, isEnabled: boolean, actorId: string) {
    const existing = await prisma.module.findUnique({ where: { key } });
    if (!existing) throw new NotFoundError(`Module '${key}' not found`);

    const updated = await prisma.$transaction(async (tx) => {
      const mod = await tx.module.update({
        where: { key },
        data: { isEnabled, version: existing.version + 1 },
      });
      await this.recordVersionAndAudit({
        tx,
        actorId,
        entityType: 'module',
        entityKey: key,
        action: 'TOGGLE',
        version: mod.version,
        status: mod.status,
        snapshot: mod,
        oldValue: { isEnabled: existing.isEnabled },
      });
      return mod;
    });
    metadataCache.invalidate('module:');
    return updated;
  }

  async addOrUpdateModuleField(
    moduleKey: string,
    field: {
      fieldKey: string;
      label: string;
      fieldType: string;
      placeholder?: string;
      helpText?: string;
      isRequired: boolean;
      isVisible: boolean;
      sortOrder: number;
      options?: unknown;
      validationRules?: Record<string, unknown>;
      defaultValue?: unknown;
    },
    actorId: string,
  ) {
    const mod = await prisma.module.findUnique({ where: { key: moduleKey } });
    if (!mod) throw new NotFoundError(`Module '${moduleKey}' not found`);

    const result = await prisma.$transaction(async (tx) => {
      const saved = await tx.moduleField.upsert({
        where: { moduleId_fieldKey: { moduleId: mod.id, fieldKey: field.fieldKey } },
        update: {
          label: field.label,
          fieldType: field.fieldType,
          placeholder: field.placeholder ?? null,
          helpText: field.helpText ?? null,
          isRequired: field.isRequired,
          isVisible: field.isVisible,
          sortOrder: field.sortOrder,
          options: (field.options ?? null) as Prisma.InputJsonValue,
          validationRules: (field.validationRules ?? null) as Prisma.InputJsonValue,
          defaultValue: (field.defaultValue ?? null) as Prisma.InputJsonValue,
        },
        create: {
          moduleId: mod.id,
          fieldKey: field.fieldKey,
          label: field.label,
          fieldType: field.fieldType,
          placeholder: field.placeholder ?? null,
          helpText: field.helpText ?? null,
          isRequired: field.isRequired,
          isVisible: field.isVisible,
          sortOrder: field.sortOrder,
          options: (field.options ?? null) as Prisma.InputJsonValue,
          validationRules: (field.validationRules ?? null) as Prisma.InputJsonValue,
          defaultValue: (field.defaultValue ?? null) as Prisma.InputJsonValue,
        },
      });
      await tx.metadataAuditLog.create({
        data: {
          actorId,
          entityType: 'module_field',
          entityKey: `${moduleKey}.${field.fieldKey}`,
          action: 'UPSERT',
          newValue: saved as unknown as Prisma.InputJsonValue,
        },
      });
      return saved;
    });
    return result;
  }

  async deleteModuleField(moduleKey: string, fieldKey: string, actorId: string) {
    const mod = await prisma.module.findUnique({ where: { key: moduleKey } });
    if (!mod) throw new NotFoundError('Module not found');
    await prisma.moduleField.delete({
      where: { moduleId_fieldKey: { moduleId: mod.id, fieldKey } },
    });
    await prisma.metadataAuditLog.create({
      data: { actorId, entityType: 'module_field', entityKey: `${moduleKey}.${fieldKey}`, action: 'DELETE' },
    });
    return { deleted: true };
  }

  // --- Forms ---
  async listForms(publishedOnly = false) {
    return prisma.formDefinition.findMany({
      where: publishedOnly ? { status: 'PUBLISHED' } : {},
      include: { fields: { orderBy: { sortOrder: 'asc' } } },
      orderBy: { name: 'asc' },
    });
  }

  async getFormByKey(key: string) {
    const cacheKey = `form:${key}`;
    const cached = metadataCache.get(cacheKey);
    if (cached) return cached;

    const form = await prisma.formDefinition.findUnique({
      where: { key },
      include: { fields: { where: { isVisible: true }, orderBy: { sortOrder: 'asc' } } },
    });
    if (!form) throw new NotFoundError(`Form '${key}' not found`);
    metadataCache.set(cacheKey, form, 60_000);
    return form;
  }

  async upsertForm(
    input: {
      key: string;
      moduleKey: string;
      name: string;
      description?: string;
      submitLabel: string;
      layout: Record<string, unknown>;
      fields?: Array<{
        fieldKey: string;
        label: string;
        fieldType: string;
        placeholder?: string;
        helpText?: string;
        section?: string;
        colSpan: number;
        isRequired: boolean;
        isVisible: boolean;
        isReadOnly: boolean;
        sortOrder: number;
        options?: unknown;
        validationRules?: Record<string, unknown>;
        conditionalRule?: Record<string, unknown>;
        defaultValue?: unknown;
      }>;
    },
    actorId: string,
    publishImmediately = true,
  ) {
    const existing = await prisma.formDefinition.findUnique({
      where: { key: input.key },
      include: { fields: true },
    });
    const nextVersion = (existing?.version ?? 0) + 1;
    const nextStatus = publishImmediately ? 'PUBLISHED' : 'DRAFT';

    const saved = await prisma.$transaction(async (tx) => {
      const form = await tx.formDefinition.upsert({
        where: { key: input.key },
        update: {
          moduleKey: input.moduleKey,
          name: input.name,
          description: input.description ?? null,
          submitLabel: input.submitLabel,
          layout: input.layout as Prisma.InputJsonValue,
          status: nextStatus,
          version: nextVersion,
        },
        create: {
          key: input.key,
          moduleKey: input.moduleKey,
          name: input.name,
          description: input.description ?? null,
          submitLabel: input.submitLabel,
          layout: input.layout as Prisma.InputJsonValue,
          status: nextStatus,
          version: 1,
        },
      });

      if (input.fields) {
        await tx.formField.deleteMany({ where: { formId: form.id } });
        if (input.fields.length > 0) {
          await tx.formField.createMany({
            data: input.fields.map((f, idx) => ({
              formId: form.id,
              fieldKey: f.fieldKey,
              label: f.label,
              fieldType: f.fieldType,
              placeholder: f.placeholder ?? null,
              helpText: f.helpText ?? null,
              section: f.section ?? null,
              colSpan: f.colSpan,
              isRequired: f.isRequired,
              isVisible: f.isVisible,
              isReadOnly: f.isReadOnly,
              sortOrder: f.sortOrder ?? idx,
              options: (f.options ?? null) as Prisma.InputJsonValue,
              validationRules: (f.validationRules ?? null) as Prisma.InputJsonValue,
              conditionalRule: (f.conditionalRule ?? null) as Prisma.InputJsonValue,
              defaultValue: (f.defaultValue ?? null) as Prisma.InputJsonValue,
            })),
          });
        }
      }

      const full = await tx.formDefinition.findUnique({
        where: { id: form.id },
        include: { fields: { orderBy: { sortOrder: 'asc' } } },
      });

      await this.recordVersionAndAudit({
        tx,
        actorId,
        entityType: 'form',
        entityKey: form.key,
        action: existing ? 'UPDATE' : 'CREATE',
        version: form.version,
        status: form.status,
        snapshot: full,
        oldValue: existing,
      });

      return full!;
    });

    metadataCache.invalidate(`form:${input.key}`);
    return saved;
  }

  async publishForm(key: string, actorId: string) {
    const existing = await prisma.formDefinition.findUnique({
      where: { key },
      include: { fields: { orderBy: { sortOrder: 'asc' } } },
    });
    if (!existing) throw new NotFoundError('Form not found');

    const updated = await prisma.$transaction(async (tx) => {
      const form = await tx.formDefinition.update({
        where: { key },
        data: { status: 'PUBLISHED', version: existing.version + 1 },
        include: { fields: { orderBy: { sortOrder: 'asc' } } },
      });
      await this.recordVersionAndAudit({
        tx,
        actorId,
        entityType: 'form',
        entityKey: key,
        action: 'PUBLISH',
        version: form.version,
        status: 'PUBLISHED',
        snapshot: form,
        oldValue: existing,
      });
      return form;
    });
    metadataCache.invalidate(`form:${key}`);
    return updated;
  }

  async rollbackEntity(entityType: string, entityKey: string, version: number, actorId: string) {
    const ver = await prisma.metadataVersion.findFirst({
      where: { entityType, entityKey, version },
    });
    if (!ver) throw new NotFoundError('Metadata version not found');

    if (entityType === 'form') {
      const snap = ver.snapshot as {
        moduleKey: string;
        name: string;
        description?: string;
        submitLabel: string;
        layout: Record<string, unknown>;
        fields?: Array<never>;
      };
      const restored = await this.upsertForm(
        {
          key: entityKey,
          moduleKey: snap.moduleKey,
          name: snap.name,
          description: snap.description,
          submitLabel: snap.submitLabel,
          layout: snap.layout ?? { columns: 2 },
          fields: snap.fields ?? [],
        },
        actorId,
        true,
      );
      await prisma.metadataAuditLog.create({
        data: {
          actorId,
          entityType,
          entityKey,
          action: 'ROLLBACK',
          newValue: { rolledBackToVersion: version },
        },
      });
      return restored;
    }

    throw new NotFoundError(`Rollback not supported for entityType '${entityType}'`);
  }

  // --- Workflows ---
  async listWorkflows() {
    return prisma.workflowDefinition.findMany({
      include: { transitions: { orderBy: { sortOrder: 'asc' } } },
      orderBy: { key: 'asc' },
    });
  }

  async getWorkflow(key: string) {
    const wf = await prisma.workflowDefinition.findUnique({
      where: { key },
      include: { transitions: { where: { isActive: true }, orderBy: { sortOrder: 'asc' } } },
    });
    if (!wf) throw new NotFoundError(`Workflow '${key}' not found`);
    return wf;
  }

  async upsertWorkflow(
    input: {
      key: string;
      name: string;
      entityType: string;
      initialStatus: string;
      statuses: unknown;
      transitions?: Array<{
        fromStatus: string;
        toStatus: string;
        actionLabel: string;
        requiredPermission?: string;
        allowedRoles: string[];
        requiresComment: boolean;
        sortOrder: number;
      }>;
    },
    actorId: string,
  ) {
    const existing = await prisma.workflowDefinition.findUnique({ where: { key: input.key } });
    const nextVersion = (existing?.version ?? 0) + 1;

    const saved = await prisma.$transaction(async (tx) => {
      const wf = await tx.workflowDefinition.upsert({
        where: { key: input.key },
        update: {
          name: input.name,
          entityType: input.entityType,
          initialStatus: input.initialStatus,
          statuses: input.statuses as Prisma.InputJsonValue,
          version: nextVersion,
        },
        create: {
          key: input.key,
          name: input.name,
          entityType: input.entityType,
          initialStatus: input.initialStatus,
          statuses: input.statuses as Prisma.InputJsonValue,
          status: 'PUBLISHED',
          version: 1,
        },
      });

      if (input.transitions) {
        await tx.workflowTransition.deleteMany({ where: { workflowId: wf.id } });
        if (input.transitions.length > 0) {
          await tx.workflowTransition.createMany({
            data: input.transitions.map((t) => ({
              workflowId: wf.id,
              fromStatus: t.fromStatus,
              toStatus: t.toStatus,
              actionLabel: t.actionLabel,
              requiredPermission: t.requiredPermission ?? null,
              allowedRoles: t.allowedRoles as Prisma.InputJsonValue,
              requiresComment: t.requiresComment,
              sortOrder: t.sortOrder,
            })),
          });
        }
      }

      const full = await tx.workflowDefinition.findUnique({
        where: { id: wf.id },
        include: { transitions: { orderBy: { sortOrder: 'asc' } } },
      });

      await this.recordVersionAndAudit({
        tx,
        actorId,
        entityType: 'workflow',
        entityKey: wf.key,
        action: existing ? 'UPDATE' : 'CREATE',
        version: wf.version,
        status: wf.status,
        snapshot: full,
        oldValue: existing,
      });

      return full!;
    });

    return saved;
  }

  // --- Menus, Widgets, Reports & History ---
  async listMenus(group?: string) {
    return prisma.menuDefinition.findMany({
      where: group ? { menuGroup: group } : {},
      orderBy: [{ menuGroup: 'asc' }, { sortOrder: 'asc' }],
    });
  }

  async upsertMenu(
    input: {
      menuGroup: string;
      key: string;
      label: string;
      href: string;
      icon?: string;
      moduleKey?: string | null;
      requiredPermission?: string | null;
      allowedRoles: string[];
      sortOrder: number;
      isVisible: boolean;
    },
    actorId: string,
  ) {
    const saved = await prisma.menuDefinition.upsert({
      where: { key: input.key },
      update: {
        menuGroup: input.menuGroup,
        label: input.label,
        href: input.href,
        icon: input.icon ?? null,
        moduleKey: input.moduleKey ?? null,
        requiredPermission: input.requiredPermission ?? null,
        allowedRoles: input.allowedRoles as Prisma.InputJsonValue,
        sortOrder: input.sortOrder,
        isVisible: input.isVisible,
      },
      create: {
        menuGroup: input.menuGroup,
        key: input.key,
        label: input.label,
        href: input.href,
        icon: input.icon ?? null,
        moduleKey: input.moduleKey ?? null,
        requiredPermission: input.requiredPermission ?? null,
        allowedRoles: input.allowedRoles as Prisma.InputJsonValue,
        sortOrder: input.sortOrder,
        isVisible: input.isVisible,
      },
    });
    await prisma.metadataAuditLog.create({
      data: { actorId, entityType: 'menu', entityKey: input.key, action: 'UPSERT', newValue: saved as unknown as Prisma.InputJsonValue },
    });
    return saved;
  }

  async listWidgets(portal?: string) {
    return prisma.dashboardWidget.findMany({
      where: portal ? { targetPortal: portal } : {},
      orderBy: { sortOrder: 'asc' },
    });
  }

  async upsertWidget(
    input: {
      key: string;
      title: string;
      description?: string;
      widgetType: string;
      dataSource: string;
      targetPortal: string;
      colSpan: number;
      sortOrder: number;
      isVisible: boolean;
      allowedRoles: string[];
      config: Record<string, unknown>;
    },
    actorId: string,
  ) {
    const saved = await prisma.dashboardWidget.upsert({
      where: { key: input.key },
      update: {
        title: input.title,
        description: input.description ?? null,
        widgetType: input.widgetType,
        dataSource: input.dataSource,
        targetPortal: input.targetPortal,
        colSpan: input.colSpan,
        sortOrder: input.sortOrder,
        isVisible: input.isVisible,
        allowedRoles: input.allowedRoles as Prisma.InputJsonValue,
        config: input.config as Prisma.InputJsonValue,
      },
      create: {
        key: input.key,
        title: input.title,
        description: input.description ?? null,
        widgetType: input.widgetType,
        dataSource: input.dataSource,
        targetPortal: input.targetPortal,
        colSpan: input.colSpan,
        sortOrder: input.sortOrder,
        isVisible: input.isVisible,
        allowedRoles: input.allowedRoles as Prisma.InputJsonValue,
        config: input.config as Prisma.InputJsonValue,
      },
    });
    await prisma.metadataAuditLog.create({
      data: { actorId, entityType: 'widget', entityKey: input.key, action: 'UPSERT', newValue: saved as unknown as Prisma.InputJsonValue },
    });
    return saved;
  }

  async listReportDefs() {
    return prisma.reportDefinition.findMany({ orderBy: { category: 'asc' } });
  }

  async upsertReportDef(
    input: {
      key: string;
      name: string;
      description?: string;
      category: string;
      dataSource: string;
      columns: string[];
      filters: string[];
      isVisible: boolean;
    },
    actorId: string,
  ) {
    const saved = await prisma.reportDefinition.upsert({
      where: { key: input.key },
      update: {
        name: input.name,
        description: input.description ?? null,
        category: input.category,
        dataSource: input.dataSource,
        columns: input.columns as Prisma.InputJsonValue,
        filters: input.filters as Prisma.InputJsonValue,
        isVisible: input.isVisible,
      },
      create: {
        key: input.key,
        name: input.name,
        description: input.description ?? null,
        category: input.category,
        dataSource: input.dataSource,
        columns: input.columns as Prisma.InputJsonValue,
        filters: input.filters as Prisma.InputJsonValue,
        isVisible: input.isVisible,
      },
    });
    await prisma.metadataAuditLog.create({
      data: { actorId, entityType: 'report', entityKey: input.key, action: 'UPSERT', newValue: saved as unknown as Prisma.InputJsonValue },
    });
    return saved;
  }

  async getAuditLogs(limit = 50) {
    return prisma.metadataAuditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: limit,
      include: { actor: { select: { id: true, email: true, firstName: true, lastName: true } } },
    });
  }

  async listVersions(entityType: string, entityKey: string) {
    return prisma.metadataVersion.findMany({
      where: { entityType, entityKey },
      orderBy: { version: 'desc' },
    });
  }
}

export const metadataService = new MetadataService();
