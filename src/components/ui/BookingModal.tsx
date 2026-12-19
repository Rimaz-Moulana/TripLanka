'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { X, Send, CheckCircle2, ArrowRight } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/components/providers/AuthProvider';
import { apiFetch } from '@/lib/api';

interface BookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultPackageTitle?: string;
}

const BookingModal = ({ isOpen, onClose, defaultPackageTitle }: BookingModalProps) => {
  const { user } = useAuth();
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    arrivalDate: '',
    departureDate: '',
    adultsCount: '2',
    preferredVehicleType: 'SUV',
    notes: defaultPackageTitle ? `Interested in: ${defaultPackageTitle}` : '',
  });

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      setSubmittedRef(null);
      setError(null);
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      if (user) {
        const res = await apiFetch<{ referenceNumber: string }>('/travel-requests', {
          method: 'POST',
          body: JSON.stringify({
            arrivalDate: formData.arrivalDate || new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
            departureDate: formData.departureDate || new Date(Date.now() + 21 * 86400000).toISOString().slice(0, 10),
            adultsCount: Number(formData.adultsCount) || 2,
            preferredVehicleType: formData.preferredVehicleType,
            additionalNotes: formData.notes,
          }),
        });
        setSubmittedRef(res.data.referenceNumber);
      } else {
        await apiFetch('/cms/public/inquiries', {
          method: 'POST',
          body: JSON.stringify({
            name: formData.name,
            email: formData.email,
            phone: formData.phone,
            subject: defaultPackageTitle ? `Tour Inquiry: ${defaultPackageTitle}` : 'Custom Sri Lanka Trip Inquiry',
            message: `Arrival: ${formData.arrivalDate || 'Flexible'}, Departure: ${formData.departureDate || 'Flexible'}, Travelers: ${formData.adultsCount}, Vehicle: ${formData.preferredVehicleType}. Notes: ${formData.notes}`,
          }),
        });
        setSubmittedRef('INQUIRY-SENT');
      }
    } catch (err) {
      setError((err as Error).message || 'Could not submit inquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
      <div className="relative w-full max-w-xl bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between p-6 border-b bg-slate-50">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Plan Your Sri Lanka Journey</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {user ? 'Submit directly to your Traveler Portal for itinerary & quotation.' : 'Send a trip inquiry or register for full portal tracking.'}
            </p>
          </div>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-slate-200 text-slate-500">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto">
          {submittedRef ? (
            <div className="text-center py-8 space-y-4">
              <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
              <h3 className="text-xl font-bold text-slate-900">
                {submittedRef === 'INQUIRY-SENT' ? 'Inquiry Received!' : `Request ${submittedRef} Submitted!`}
              </h3>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                Our Sri Lanka travel specialists have received your details and will prepare a personalized itinerary & quotation.
              </p>
              <div className="flex justify-center gap-3 pt-2">
                {user ? (
                  <Button
                    onClick={() => {
                      onClose();
                      router.push('/portal/requests');
                    }}
                    className="rounded-full gap-2"
                  >
                    View in Traveler Portal <ArrowRight className="w-4 h-4" />
                  </Button>
                ) : (
                  <Link href="/register" onClick={onClose}>
                    <Button className="rounded-full gap-2">
                      Create Traveler Account <ArrowRight className="w-4 h-4" />
                    </Button>
                  </Link>
                )}
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && <div className="p-3 rounded-xl bg-red-50 text-red-700 text-xs font-medium">{error}</div>}
              {!user && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-600">Full Name *</label>
                    <Input required value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} placeholder="Sarah Jenkins" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-600">Email *</label>
                    <Input type="email" required value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} placeholder="sarah@example.com" />
                  </div>
                  <div className="space-y-1 md:col-span-2">
                    <label className="text-xs font-semibold text-slate-600">WhatsApp / Phone</label>
                    <Input value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} placeholder="+44 7700 900123" />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-600">Arrival Date *</label>
                  <Input type="date" required value={formData.arrivalDate} onChange={(e) => setFormData({ ...formData, arrivalDate: e.target.value })} />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-600">Departure Date *</label>
                  <Input type="date" required value={formData.departureDate} onChange={(e) => setFormData({ ...formData, departureDate: e.target.value })} />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-600">Travelers</label>
                  <Input type="number" min={1} value={formData.adultsCount} onChange={(e) => setFormData({ ...formData, adultsCount: e.target.value })} />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-600">Preferred Vehicle</label>
                  <select
                    value={formData.preferredVehicleType}
                    onChange={(e) => setFormData({ ...formData, preferredVehicleType: e.target.value })}
                    className="w-full h-10 rounded-md border border-slate-200 px-3 text-sm"
                  >
                    <option value="SEDAN">Sedan (1-3 pax)</option>
                    <option value="SUV">SUV (1-5 pax)</option>
                    <option value="LUXURY">Luxury Vehicle</option>
                    <option value="VAN">KDH Van (4-9 pax)</option>
                    <option value="MINI_BUS">Mini Bus (10-22 pax)</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600">Interests & Special Notes</label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="Kandy, Ella, Yala safari, boutique hotels..."
                  className="w-full min-h-[90px] rounded-xl border border-slate-200 p-3 text-sm"
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                {!user ? (
                  <Link href="/portal/requests/new" onClick={onClose} className="text-xs font-semibold text-primary hover:underline">
                    Or sign in for full custom request form →
                  </Link>
                ) : (
                  <span className="text-xs text-slate-500">Logged in as {user.email}</span>
                )}
                <Button type="submit" disabled={submitting} className="rounded-xl px-6 gap-2">
                  <Send className="w-4 h-4" />
                  {submitting ? 'Submitting...' : user ? 'Submit Request' : 'Send Inquiry'}
                </Button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default BookingModal;
