import { Check, Minus } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DATE_LIMITS, formatDate, formatNumber } from "@/lib/format";
import type { FieldDef, FieldValue } from "@/components/collections/data";
import { NativeSelect } from "./native-select";

/** Özel alan değerini tabloda / kartta gösterir (tipine göre) */
export function FieldValueDisplay({ field, value }: { field: FieldDef; value?: FieldValue }) {
  if (field.field_type === "checkbox") {
    return value?.value_bool ? (
      <Check className="size-4 text-emerald-300" aria-label="Evet" />
    ) : (
      <Minus className="size-4 text-muted-foreground/50" aria-label="Hayır" />
    );
  }
  const text = formatFieldValue(field, value);
  return text ? <span>{text}</span> : <span className="text-muted-foreground/50">–</span>;
}

export function formatFieldValue(field: FieldDef, value?: FieldValue): string {
  if (!value) return "";
  switch (field.field_type) {
    case "text":
      return value.value_text ?? "";
    case "number":
      return formatNumber(value.value_number);
    case "date":
      return formatDate(value.value_date);
    case "checkbox":
      return value.value_bool ? "Evet" : "Hayır";
    case "select":
      return field.options.find((o) => o.option_no === value.option_no)?.label ?? "";
  }
}

/** Form input'unun başlangıç değeri (procedure'ün beklediği metin biçiminde) */
function inputDefault(field: FieldDef, value?: FieldValue): string {
  if (!value) return "";
  switch (field.field_type) {
    case "text":
      return value.value_text ?? "";
    case "number":
      return value.value_number?.toString() ?? "";
    case "date":
      return value.value_date ?? "";
    case "select":
      return value.option_no?.toString() ?? "";
    default:
      return "";
  }
}

/** Alan tipine göre form girdisi; adı field_<id> (actions/items.ts bu adı okur) */
export function FieldInput({
  field,
  value,
  disabled,
}: {
  field: FieldDef;
  value?: FieldValue;
  disabled?: boolean;
}) {
  const id = `field_${field.field_id}`;
  const required = field.is_required && field.field_type !== "checkbox";

  if (field.field_type === "checkbox") {
    return (
      <label htmlFor={id} className="flex h-8 items-center gap-2 text-sm">
        <input
          id={id}
          name={id}
          type="checkbox"
          defaultChecked={!!value?.value_bool}
          disabled={disabled}
          className="size-4 accent-primary"
        />
        {field.name}
      </label>
    );
  }

  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>
        {field.name}
        {required && <span className="text-destructive">*</span>}
      </Label>
      {field.field_type === "select" ? (
        <NativeSelect id={id} name={id} defaultValue={inputDefault(field, value)} required={required} disabled={disabled}>
          <option value="">Seçiniz…</option>
          {field.options.map((o) => (
            <option key={o.option_no} value={o.option_no}>
              {o.label}
            </option>
          ))}
        </NativeSelect>
      ) : (
        <Input
          id={id}
          name={id}
          type={field.field_type === "number" ? "number" : field.field_type === "date" ? "date" : "text"}
          step={field.field_type === "number" ? "0.01" : undefined}
          {...(field.field_type === "date" && DATE_LIMITS)}
          defaultValue={inputDefault(field, value)}
          required={required}
          disabled={disabled}
        />
      )}
    </div>
  );
}
