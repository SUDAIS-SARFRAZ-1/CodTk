"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import Script from "next/script";
import { useRouter } from "next/navigation";
import { track } from "@/lib/analytics";
import { ATTACHMENT_ACCEPT, attachmentError } from "@/features/contact/attachment";
import {
  contactFormSchema,
  PROJECT_TYPE_ALIASES,
  PROJECT_TYPES,
  type ContactFormInput,
} from "@/features/contact/schema";
import { useSubmitContactForm } from "@/features/contact/useSubmitContactForm";
import { Icon } from "@/components/codtk/primitives";

const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, options: { sitekey: string }) => string;
      reset: (widgetId: string) => void;
      remove: (widgetId: string) => void;
    };
  }
}

type Errors = Partial<Record<keyof ContactFormInput | "file", string>>;

// Form field: label, input, and an error line that CSS reveals next to an aria-invalid control.
function Field({
  id,
  label,
  required,
  error,
  full,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  full?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={`ctk-field${full ? " ctk-full" : ""}`}>
      <label htmlFor={id}>
        {label} {required && <em aria-hidden="true">*</em>}
      </label>
      {children}
      {error && (
        <p className="ctk-err" id={`${id}-e`}>
          <Icon name="alert" />
          {error}
        </p>
      )}
    </div>
  );
}

// The quote form inside the design system's enquiry panel. Validates with the shared Zod schema
// for instant feedback; the server re-validates everything (rules.md §5).
export function ContactForm() {
  // Pre-select the service from `#service=` (FR-3; older links use `?service=`) after load instead of via useSearchParams, so the
  // form is server-rendered (no Suspense fallback) and nothing below it shifts when it appears.
  const projectTypeRef = useRef<HTMLSelectElement>(null);
  useEffect(() => {
    const { hash, search } = window.location;
    const service = new URLSearchParams(hash.slice(1) || search).get("service") ?? "";
    const match = PROJECT_TYPES.find((type) => type === (PROJECT_TYPE_ALIASES[service] ?? service));
    if (match && projectTypeRef.current) projectTypeRef.current.value = match;
    // No element has this fragment as its id, so Next would keep the previous page's scroll position.
    if (hash.startsWith("#service=")) window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  const renderedAtRef = useRef(0);
  const turnstileRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | undefined>(undefined);

  // Explicit render: the script may already be loaded from an earlier visit to this page.
  function renderTurnstile() {
    if (!TURNSTILE_SITE_KEY || !window.turnstile || !turnstileRef.current || widgetIdRef.current) return;
    widgetIdRef.current = window.turnstile.render(turnstileRef.current, { sitekey: TURNSTILE_SITE_KEY });
  }

  useEffect(() => {
    renderedAtRef.current = Date.now();
    renderTurnstile();
    return () => {
      if (widgetIdRef.current) window.turnstile?.remove(widgetIdRef.current);
      widgetIdRef.current = undefined;
    };
  }, []);
  const router = useRouter();
  const { mutate, isPending, isSuccess, error } = useSubmitContactForm();
  const [fieldErrors, setFieldErrors] = useState<Errors>({});

  const invalid = (k: keyof Errors, id: string) =>
    fieldErrors[k] ? { "aria-invalid": true, "aria-describedby": `${id}-e` } : {};

  // Check one field against the shared schema when the visitor leaves it, and clear its error as
  // soon as it is fixed. Submit still validates everything (and the server re-validates).
  const checkField = (k: "name" | "email" | "message", value: string, onBlur: boolean) => {
    if (onBlur && !value) return;
    if (!onBlur && !fieldErrors[k]) return;
    const r = contactFormSchema.shape[k].safeParse(value);
    setFieldErrors((prev) => ({ ...prev, [k]: r.success ? undefined : r.error.issues[0].message }));
  };
  const live = (k: "name" | "email" | "message") => ({
    onBlur: (e: { currentTarget: { value: string } }) => checkField(k, e.currentTarget.value, true),
    onInput: (e: { currentTarget: { value: string } }) => checkField(k, e.currentTarget.value, false),
  });

  return (
    <div className={`ctk-panel ctk-glow${isSuccess ? " is-sent" : ""}`}>
      <h2 className="ctk-panel__h">Get your fixed quote</h2>

      {/* Always mounted, so the success message is announced when it appears (rules.md §34). */}
      <div aria-live="polite">
        {isSuccess && (
          <div className="ctk-done">
            <svg viewBox="0 0 72 72" aria-hidden="true">
              <circle cx="36" cy="36" r="34" pathLength={214} />
              <path d="M23 37l9 9 18-20" />
            </svg>
            <h3 className="ctk-panel__h">Message received.</h3>
            <p className="ctk-p" style={{ marginTop: 12 }}>
              Thank you. We will reply within 24 hours, Monday to Saturday.
            </p>
          </div>
        )}
      </div>

      <form
        className="ctk-form"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          const formData = new FormData(e.currentTarget);
          const input = {
            name: String(formData.get("name") ?? ""),
            email: String(formData.get("email") ?? ""),
            projectType: String(formData.get("projectType") ?? ""),
            message: String(formData.get("message") ?? ""),
            website: String(formData.get("website") ?? ""),
            renderedAt: renderedAtRef.current,
            // Turnstile writes its token into this hidden input inside the widget.
            turnstileToken: String(formData.get("cf-turnstile-response") ?? ""),
          };
          const picked = formData.get("file");
          const file = picked instanceof File && picked.size > 0 ? picked : undefined;
          const fileError = file && attachmentError(file.name, file.size);
          const parsed = contactFormSchema.safeParse(input);
          if (!parsed.success || fileError) {
            const errors: Errors = { file: fileError };
            for (const issue of parsed.error?.issues ?? []) {
              const key = issue.path[0] as keyof ContactFormInput;
              errors[key] = issue.message;
            }
            setFieldErrors(errors);
            return;
          }
          setFieldErrors({});
          mutate({ data: parsed.data, file }, {
            onSuccess: () => {
              track("generate_lead", { project_type: parsed.data.projectType });
              router.push("/thank-you");
            },
            // Each token is single-use, so a failed attempt needs a fresh one.
            onError: () => {
              if (widgetIdRef.current) window.turnstile?.reset(widgetIdRef.current);
            },
          });
        }}
      >
        {/* Honeypot — hidden from real visitors via CSS, not just visually offscreen */}
        <div hidden aria-hidden="true">
          <label htmlFor="website">Website</label>
          <input type="text" id="website" name="website" tabIndex={-1} autoComplete="off" />
        </div>

        <Field id="name" label="Full name" required error={fieldErrors.name}>
          <input
            className="ctk-input"
            id="name"
            name="name"
            autoComplete="name"
            required
            placeholder="Your name"
            {...invalid("name", "name")}
            {...live("name")}
          />
        </Field>
        <Field id="email" label="Email" required error={fieldErrors.email}>
          <input
            className="ctk-input"
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="name@company.com"
            {...invalid("email", "email")}
            {...live("email")}
          />
        </Field>
        <Field id="projectType" label="Project type" full>
          <div className="ctk-select">
            <select ref={projectTypeRef} className="ctk-input" id="projectType" name="projectType" defaultValue={PROJECT_TYPES[PROJECT_TYPES.length - 1]}>
              {PROJECT_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>
        </Field>

        <Field id="message" label="Project details" required error={fieldErrors.message} full>
          <textarea
            className="ctk-input"
            id="message"
            name="message"
            required
            placeholder="What do you want to build? Links to examples or designs are welcome."
            {...invalid("message", "message")}
            {...live("message")}
          />
        </Field>

        <Field id="file" label="Attach your PRD or SRS (optional)" error={fieldErrors.file} full>
          <input
            className="ctk-input ctk-file"
            id="file"
            name="file"
            type="file"
            accept={ATTACHMENT_ACCEPT}
            aria-describedby={fieldErrors.file ? "file-e file-h" : "file-h"}
            aria-invalid={fieldErrors.file ? true : undefined}
            onChange={(e) => {
              const f = e.currentTarget.files?.[0];
              setFieldErrors((prev) => ({ ...prev, file: f ? attachmentError(f.name, f.size) : undefined }));
            }}
          />
          <p className="ctk-hint" id="file-h">
            PDF or Word, up to 4 MB.
          </p>
        </Field>

        {TURNSTILE_SITE_KEY && (
          <div className="ctk-full">
            <Script
              src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
              strategy="lazyOnload"
              onReady={renderTurnstile}
            />
            <div ref={turnstileRef} />
          </div>
        )}

        {error && (
          <p role="alert" className="ctk-full" style={{ color: "var(--danger)", fontSize: 14 }}>
            {error.message}
          </p>
        )}

        <div className="ctk-full ctk-form__foot">
          <p className="ctk-meta">
            By sending this form you agree to our <Link href="/privacy">Privacy Policy</Link> and{" "}
            <Link href="/terms">Terms of Use</Link>.
          </p>
          <button className="ctk-btn ctk-btn--primary" type="submit" disabled={isPending}>
            {isPending ? "Sending…" : "Get my fixed quote"}
            {isPending && <i className="ctk-spin" aria-hidden="true" />}
          </button>
        </div>
      </form>
    </div>
  );
}
