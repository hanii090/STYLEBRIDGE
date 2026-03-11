// store/useFormStore.ts — Zustand-powered form validation
import { create } from 'zustand';

export type ValidationRule =
  | { type: 'required'; message?: string }
  | { type: 'email'; message?: string }
  | { type: 'minLength'; value: number; message?: string }
  | { type: 'maxLength'; value: number; message?: string }
  | { type: 'pattern'; regex: RegExp; message?: string };

export interface FormField {
  value: string;
  error: string | null;
  touched: boolean;
}

export type FormSchema = Record<string, ValidationRule[]>;

interface FormState {
  fields: Record<string, FormField>;
  isSubmitting: boolean;

  setField: (name: string, value: string) => void;
  touchField: (name: string) => void;
  validateField: (name: string, rules: ValidationRule[]) => string | null;
  validateAll: (schema: FormSchema) => boolean;
  resetForm: (initialValues?: Record<string, string>) => void;
  setSubmitting: (value: boolean) => void;
  isValid: (schema: FormSchema) => boolean;
}

function runRules(value: string, rules: ValidationRule[]): string | null {
  for (const rule of rules) {
    const trimmed = value.trim();
    switch (rule.type) {
      case 'required':
        if (!trimmed) return rule.message ?? 'This field is required';
        break;
      case 'email': {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (trimmed && !emailRegex.test(trimmed))
          return rule.message ?? 'Enter a valid email address';
        break;
      }
      case 'minLength':
        if (trimmed.length < rule.value)
          return rule.message ?? `Must be at least ${rule.value} characters`;
        break;
      case 'maxLength':
        if (trimmed.length > rule.value)
          return rule.message ?? `Must be at most ${rule.value} characters`;
        break;
      case 'pattern':
        if (trimmed && !rule.regex.test(trimmed))
          return rule.message ?? 'Invalid format';
        break;
    }
  }
  return null;
}

export const useFormStore = create<FormState>((set, get) => ({
  fields: {},
  isSubmitting: false,

  setField: (name, value) => {
    set((state) => ({
      fields: {
        ...state.fields,
        [name]: {
          value,
          error: state.fields[name]?.touched
            ? state.fields[name]?.error ?? null
            : null,
          touched: state.fields[name]?.touched ?? false,
        },
      },
    }));
  },

  touchField: (name) => {
    set((state) => ({
      fields: {
        ...state.fields,
        [name]: {
          ...state.fields[name],
          touched: true,
        },
      },
    }));
  },

  validateField: (name, rules) => {
    const value = get().fields[name]?.value ?? '';
    const error = runRules(value, rules);
    set((state) => ({
      fields: {
        ...state.fields,
        [name]: {
          value: state.fields[name]?.value ?? '',
          error,
          touched: true,
        },
      },
    }));
    return error;
  },

  validateAll: (schema) => {
    const { fields } = get();
    let allValid = true;
    const updatedFields: Record<string, FormField> = { ...fields };

    for (const [name, rules] of Object.entries(schema)) {
      const value = fields[name]?.value ?? '';
      const error = runRules(value, rules);
      updatedFields[name] = { value, error, touched: true };
      if (error) allValid = false;
    }

    set({ fields: updatedFields });
    return allValid;
  },

  resetForm: (initialValues = {}) => {
    const fields: Record<string, FormField> = {};
    for (const [key, value] of Object.entries(initialValues)) {
      fields[key] = { value, error: null, touched: false };
    }
    set({ fields, isSubmitting: false });
  },

  setSubmitting: (value) => set({ isSubmitting: value }),

  isValid: (schema) => {
    const { fields } = get();
    for (const [name, rules] of Object.entries(schema)) {
      const value = fields[name]?.value ?? '';
      if (runRules(value, rules)) return false;
    }
    return true;
  },
}));

// ─── Validation schemas ───────────────────────────────────────────────────────

export const loginSchema: FormSchema = {
  email: [
    { type: 'required', message: 'Email is required' },
    { type: 'email', message: 'Enter a valid email address' },
  ],
  password: [
    { type: 'required', message: 'Password is required' },
    { type: 'minLength', value: 6, message: 'Password must be at least 6 characters' },
  ],
};

export const registerSchema: FormSchema = {
  name: [
    { type: 'required', message: 'Name is required' },
    { type: 'minLength', value: 2, message: 'Name must be at least 2 characters' },
  ],
  email: [
    { type: 'required', message: 'Email is required' },
    { type: 'email', message: 'Enter a valid email address' },
  ],
  password: [
    { type: 'required', message: 'Password is required' },
    { type: 'minLength', value: 6, message: 'Password must be at least 6 characters' },
  ],
};
