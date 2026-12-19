import { complete } from '../../supabase/functions/_shared/access.js';
import { useState, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Shield, Upload, CheckCircle, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { getStateConfig } from "../lib/mechanicLicenceConfig";

export default function VerificationUploadTab({ profile, onSubmitted }) {
  const [form, setForm] = useState({
    mvri_licence_number: profile?.mvri_licence_number || "",
    mvri_licence_type: profile?.mvri_licence_type || "",
    utility_bill_url: profile?.utility_bill_url || "",
  });
  const [uploadingBill, setUploadingBill] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const billInputRef = useRef(/** @type {HTMLInputElement|null} */ (null));

  const stateConfig = getStateConfig(profile?.state);
  const update = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const handleUploadBill = async (file) => {
    if (!file || !['image/png','image/jpeg','application/pdf'].includes(file.type) || !file.size || file.size > 5242880) {
      toast.error('Choose a PNG, JPEG or PDF up to 5 MB.'); return;
    }
    setUploadingBill(true);
    try {
      const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
      update("utility_bill_url", file_uri);
      toast.success("Utility bill uploaded.");
    } catch {
      toast.error("Upload failed. Try again.");
    } finally {
      setUploadingBill(false);
    }
  };

  const handleSubmit = async () => {
    if (!complete({ ...profile, ...form })) { toast.error("Complete all business, credential and address fields."); return; }
    setLoading(true);
    try {
      await base44.functions.invoke('updateMyMechanicProfile', {
        profile_id: profile.id, termsAccepted: accepted,
        updates: {
          mvri_licence_number: form.mvri_licence_number,
          mvri_licence_type: form.mvri_licence_type,
          utility_bill_url: form.utility_bill_url || null,
          verification_status: "pending",
        },
      });
      setSubmitted(true);
      if (onSubmitted) onSubmitted();
    } catch (err) {
      toast.error("Something went wrong: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Just submitted — show confirmation
  if (submitted || (profile?.verification_status === "pending" && profile.partner_terms_version === "2026-12-19" && complete(profile))) {
    return (
      <div className="rounded-xl bg-amber-50 border border-amber-200 p-6 text-center space-y-3">
        <Shield className="h-10 w-10 text-amber-500 mx-auto" />
        <h3 className="font-heading font-bold text-lg">Submitted for Verification</h3>
        <p className="text-sm text-amber-800 leading-relaxed">
          Your application is pending. Check this portal for updates. Leads remain locked until approval.
        </p>
          </div>
    );
  }

  return (
    <div className="space-y-5">{profile?.verification_status === "rejected" && <p role="alert">Please revise your application. {profile.verification_notes}</p>}
      <div className="rounded-xl bg-blue-50 border border-blue-200 p-4 flex gap-3">
        <Shield className="h-4 w-4 text-blue-600 flex-shrink-0 mt-0.5" />
        <div className="text-xs text-blue-800 space-y-1">
          <p className="font-bold text-blue-900">Verify your credentials — {profile?.state}</p>
          <p>Upload your licence/qualification details below. Once verified, you'll unlock access to live leads. Review times vary.</p>
        </div>
      </div>

      {stateConfig?.infoBox && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 flex gap-2 text-xs text-amber-800">
          <span className="flex-shrink-0">ℹ️</span>
          <p>{stateConfig.infoBox}</p>
        </div>
      )}

      {/* ABN */}
      <div className="space-y-1.5">
        <Label className="text-xs font-medium text-muted-foreground">ABN (Read-only)</Label>
        <div className="h-11 rounded-lg bg-secondary/30 border border-secondary px-3 py-2 flex items-center text-xs text-muted-foreground font-mono">
          {profile?.abn || "—"}
        </div>
        <p className="text-[11px] text-muted-foreground">Your ABN from business registration is used for verification purposes.</p>
      </div>

      {/* Licence number */}
      <div className="space-y-1.5">
        <Label className="text-xs font-medium text-muted-foreground">
          {stateConfig?.licenceLabel || "Licence / Certificate Number"}
        </Label>
        <Input
          value={form.mvri_licence_number}
          onChange={e => update("mvri_licence_number", e.target.value)}
          placeholder={stateConfig?.licencePlaceholder || "Enter number"}
          className="h-11 bg-secondary/50 border-0"
        />
        <p className="text-[11px] text-muted-foreground leading-relaxed">
          {stateConfig?.licenceHint}{" "}
          {stateConfig?.verifyUrl && (
            <a href={stateConfig.verifyUrl} target="_blank" rel="noopener noreferrer" className="underline text-blue-600">
              Check {stateConfig.verifyLabel} →
            </a>
          )}
        </p>
      </div>

      {/* Licence type */}
      <div className="space-y-1.5">
        <Label className="text-xs font-medium text-muted-foreground">
          {stateConfig?.requiresLicence ? "Licence Type" : "Qualification Type"}
        </Label>
        <Select value={form.mvri_licence_type} onValueChange={v => update("mvri_licence_type", v)}>
          <SelectTrigger className="h-11 bg-secondary/50 border-0">
            <SelectValue placeholder="Select type…" />
          </SelectTrigger>
          <SelectContent>
            {(stateConfig?.licenceTypes || ["Other"]).map(t => (
              <SelectItem key={t} value={t}>{t}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Address proof — mobile mechanics: redacted utility bill */}
      {profile?.mechanic_type === "mobile_mechanic" && (
        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-muted-foreground">Proof of Address *</Label>
          <p className="text-[11px] text-muted-foreground">Upload a recent utility bill with account details covered. Do not send photo ID.</p>
          {form.utility_bill_url ? (
            <div className="flex items-center gap-3 rounded-xl bg-emerald-50 border border-emerald-200 p-3">
              <CheckCircle className="h-4 w-4 text-emerald-600 flex-shrink-0" />
              <span className="text-xs text-emerald-800 font-semibold">Document uploaded</span>
              <button onClick={() => update("utility_bill_url", "")} className="ml-auto text-xs text-muted-foreground hover:text-destructive">Remove</button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => billInputRef.current?.click()}
              disabled={uploadingBill}
              className="w-full h-20 rounded-xl border-2 border-dashed border-border bg-secondary/30 flex flex-col items-center justify-center gap-1 hover:border-accent transition-colors text-muted-foreground"
            >
              {uploadingBill ? <Loader2 className="h-5 w-5 animate-spin" /> : <Upload className="h-5 w-5" />}
              <span className="text-xs font-medium">{uploadingBill ? "Uploading…" : "Tap to upload redacted utility bill"}</span>
            </button>
          )}
          <input
            ref={billInputRef}
            type="file"
            accept="image/jpeg,image/png,application/pdf"
            className="hidden"
            onChange={e => { if (e.target.files[0]) handleUploadBill(e.target.files[0]); }}
          />
        </div>
      )}

      {/* Utility bill — workshops only */}
      {profile?.mechanic_type === "workshop" && (
        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-muted-foreground">Proof of Business Address (Utility Bill) *</Label>
          <p className="text-[11px] text-muted-foreground">Upload a recent utility bill showing your workshop address. Cover billing details.</p>
          {form.utility_bill_url ? (
            <div className="flex items-center gap-3 rounded-xl bg-emerald-50 border border-emerald-200 p-3">
              <CheckCircle className="h-4 w-4 text-emerald-600 flex-shrink-0" />
              <span className="text-xs text-emerald-800 font-semibold">Utility bill uploaded</span>
              <button onClick={() => update("utility_bill_url", "")} className="ml-auto text-xs text-muted-foreground hover:text-destructive">Remove</button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => billInputRef.current?.click()}
              disabled={uploadingBill}
              className="w-full h-20 rounded-xl border-2 border-dashed border-border bg-secondary/30 flex flex-col items-center justify-center gap-1 hover:border-accent transition-colors text-muted-foreground"
            >
              {uploadingBill ? <Loader2 className="h-5 w-5 animate-spin" /> : <Upload className="h-5 w-5" />}
              <span className="text-xs font-medium">{uploadingBill ? "Uploading…" : "Tap to upload utility bill"}</span>
            </button>
          )}
          <input
            ref={billInputRef}
            type="file"
            accept="image/jpeg,image/png,application/pdf"
            className="hidden"
            onChange={e => { if (e.target.files[0]) handleUploadBill(e.target.files[0]); }}
          />
        </div>
      )}

      <p className="text-sm text-slate-600">Your account email must be confirmed before review. Remove unrelated personal information from uploads.</p>
      <label className="flex gap-2 text-sm"><input type="checkbox" checked={accepted} onChange={e => setAccepted(e.target.checked)}/><span>I accept the <a className="underline" href="/partner-terms" target="_blank" rel="noopener noreferrer">partner terms</a> and authorise credential checks.</span></label>
      <Button
        onClick={handleSubmit}
        disabled={!accepted || uploadingBill || loading}
        className="w-full h-12 font-heading font-bold text-sm bg-accent text-accent-foreground hover:bg-accent/90"
      >
        {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Submitting…</> : "Submit for Verification"}
      </Button>
    </div>
  );
}