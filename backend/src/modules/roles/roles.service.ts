import { prisma } from '../../config/prisma.js';
import { ConflictError, ForbiddenError, NotFoundError } from '../../common/errors.js';
import { writeAuditLog } from '../../common/audit.js';

export class RolesService {
  async listRoles() {
    const roles = await prisma.role.findMany({
      orderBy: [{ isSystem: 'desc' }, { name: 'asc' }],
      include: {
        rolePermissions: {
          include: { permission: true },
        },
        _count: { select: { userRoles: true } },
      },
    });

    return roles.map((r) => ({
      id: r.id,
      code: r.code,
      name: r.name,
      description: r.description,
      isSystem: r.isSystem,
      isActive: r.isActive,
      userCount: r._count.userRoles,
      permissions: r.rolePermissions.map((rp) => rp.permission),
    }));
  }

  async listPermissions() {
    return prisma.permission.findMany({
      orderBy: [{ moduleKey: 'asc' }, { action: 'asc' }],
    });
  }

  async createRole(
    input: { code: string; name: string; description?: string; permissionCodes: string[] },
    actorId: string,
  ) {
    const existing = await prisma.role.findUnique({ where: { code: input.code } });
    if (existing) throw new ConflictError('Role code already exists');

    const perms = await prisma.permission.findMany({
      where: { code: { in: input.permissionCodes } },
    });

    const role = await prisma.$transaction(async (tx) => {
      const created = await tx.role.create({
        data: {
          code: input.code,
          name: input.name,
          description: input.description ?? null,
          isSystem: false,
        },
      });
      if (perms.length > 0) {
        await tx.rolePermission.createMany({
          data: perms.map((p) => ({ roleId: created.id, permissionId: p.id })),
        });
      }
      await writeAuditLog(
        {
          actorId,
          action: 'ROLE_CREATED',
          entityType: 'Role',
          entityId: created.id,
          details: { code: created.code, permissionCodes: perms.map((p) => p.code) },
        },
        tx,
      );
      return created;
    });

    return role;
  }

  async updateRole(
    id: string,
    input: { name?: string; description?: string | null; isActive?: boolean; permissionCodes?: string[] },
    actorId: string,
  ) {
    const role = await prisma.role.findUnique({ where: { id } });
    if (!role) throw new NotFoundError('Role not found');
    if (role.code === 'SUPER_ADMIN' && input.isActive === false) {
      throw new ForbiddenError('Cannot deactivate SUPER_ADMIN role');
    }

    await prisma.$transaction(async (tx) => {
      await tx.role.update({
        where: { id },
        data: {
          ...(input.name !== undefined ? { name: input.name } : {}),
          ...(input.description !== undefined ? { description: input.description } : {}),
          ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
        },
      });

      if (input.permissionCodes !== undefined) {
        const perms = await tx.permission.findMany({
          where: { code: { in: input.permissionCodes } },
        });
        await tx.rolePermission.deleteMany({ where: { roleId: id } });
        if (perms.length > 0) {
          await tx.rolePermission.createMany({
            data: perms.map((p) => ({ roleId: id, permissionId: p.id })),
          });
        }
      }

      await writeAuditLog(
        {
          actorId,
          action: 'ROLE_UPDATED',
          entityType: 'Role',
          entityId: id,
          details: input,
        },
        tx,
      );
    });

    return prisma.role.findUnique({
      where: { id },
      include: { rolePermissions: { include: { permission: true } } },
    });
  }
}

export const rolesService = new RolesService();
