# HRMS Form Design Standards

This document outlines the standard design patterns, components, and interactions to be applied consistently across all forms in the HRMS application.

---

## 1. Text Input & Styling

### Input Fields
- **Border radius:** Use `rounded-lg` (medium rounded corners, following Company Info style)
- **CSS class:** Use the standard `inputClass`
  ```typescript
  const inputClass = 
    'w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-indigo-500 outline-none disabled:bg-gray-50 disabled:text-gray-400';
  ```

### Textarea Fields
- **Border radius:** Use `rounded-lg` (consistent with inputs)
- **CSS class:** Use the standard `areaClass`
  ```typescript
  const areaClass = 
    'w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-indigo-500 outline-none resize-none';
  ```

### Labels
- **CSS class:** Use the standard `labelClass`
  ```typescript
  const labelClass = 'block text-xs font-semibold text-gray-700 mb-1.5';
  ```
- **Required fields:** Mark with red asterisk using `<Req />` component
  ```typescript
  const Req = () => <span className="text-red-500">*</span>;
  ```

### Hints / Helper Text
- **CSS class:** Use the standard `hintClass`
  ```typescript
  const hintClass = 'text-xs text-gray-500 mt-1.5';
  ```

---

## 2. Dropdown with Add Functionality

Every dropdown should include the ability to add new options on the fly (following the Company Info "Ownership" pattern).

### Implementation
- Use the `SelectWithAdd` component: [`components/SelectWithAdd.tsx`](frontend/src/components/SelectWithAdd.tsx)
- Options are stored in browser `localStorage` and persist across sessions
- Duplicates are detected (case-insensitive) and existing options are selected instead of creating duplicates

### Example Usage
```typescript
import SelectWithAdd from '@/components/SelectWithAdd';

<SelectWithAdd
  storageKey="skills.types"
  defaults={['Technical', 'Behavioral', 'Functional', 'Leadership', 'Language']}
  value={form.skill_type}
  onChange={(v) => set('skill_type', v)}
  placeholder="Select skill type"
  noun="skill type"
  inputClass={inputClass}
/>
```

### Props
- **`storageKey`** (string): Unique key for localStorage. Use hierarchical naming: `feature.field`
- **`defaults`** (string[]): Built-in options to always show
- **`value`** (string): Current selected value
- **`onChange`** (function): Callback when value changes
- **`placeholder`** (string): Placeholder text in dropdown
- **`noun`** (string): Singular noun for UI text, e.g., "skill type" → "New skill type"
- **`inputClass`** (string): Tailwind classes for input styling

### Workflow
1. User clicks **+** button
2. Input field appears below the dropdown (with autofocus)
3. User types a value and presses Enter or clicks **Add**
4. Value is saved to localStorage and selected
5. Next time form loads, the value appears in the dropdown list

### UI Elements
- **+ Button:** Indigo background (`bg-indigo-600`), `rounded-lg`, positioned to the right of dropdown
- **Add Button:** Green (`bg-green-600`), `rounded-lg`
- **Cancel Button:** Gray (`bg-gray-200`), `rounded-lg`

---

## 3. Form Layout & Structure

### Form Card
```typescript
<div className="p-6">
  <div className="w-full bg-white border border-gray-200 rounded-2xl shadow-sm p-8">
    {/* Form content */}
  </div>
</div>
```

### Form Header
```typescript
<div className="flex items-start justify-between mb-6">
  <div>
    <h2 className="text-xl font-bold text-gray-900">
      {editing ? 'Edit [Entity]' : 'Create [Entity]'}
    </h2>
    <p className="text-xs text-gray-500 mt-1">
      Organization Management / [Section] / {editing ? 'Edit' : 'Create'}
    </p>
  </div>
  <span
    className={`text-xs font-semibold px-3 py-1 rounded-full ${
      editing ? 'bg-amber-50 text-amber-700' : 'bg-green-50 text-green-700'
    }`}
  >
    {editing ? 'Editing' : 'New Record'}
  </span>
</div>
```

### Sections
Organize form fields into lettered sections (A, B, C, etc.):
```typescript
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="py-6 border-t border-gray-200 first:border-t-0 first:pt-0 space-y-4">
      <h3 className="text-base font-bold text-gray-900">{title}</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-5">{children}</div>
    </section>
  );
}
```

Usage:
```typescript
<Section title="A. Basic Information">
  {/* form fields */}
</Section>
```

### Form Buttons
```typescript
<div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
  <button
    onClick={() => setView(null)}
    className="px-5 py-2 border border-gray-300 text-gray-700 text-sm font-semibold rounded-lg hover:bg-gray-50"
  >
    Cancel
  </button>
  {!editing && (
    <button
      onClick={() => save('Draft')}
      disabled={saving}
      className="px-5 py-2 border border-indigo-500 text-indigo-600 text-sm font-semibold rounded-lg hover:bg-indigo-50 disabled:opacity-50"
    >
      Save as Draft
    </button>
  )}
  <button
    onClick={() => save(form.status)}
    disabled={saving}
    className="px-6 py-2 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-700 disabled:opacity-50"
  >
    {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create [Entity]'}
  </button>
</div>
```

---

## 4. Save Confirmation & Toast Notifications

### On Save (Create/Update)
**ALWAYS ask for confirmation before saving.** Follow this workflow:

1. User fills form and clicks "Create [Entity]" or "Save Changes"
2. Show **confirmation dialog** asking to confirm the action
3. If confirmed: Save to API
4. Show **success toast** with confirmation message
5. Close the form/modal
6. Reload the data list

### Implementation
```typescript
import { ToastContainer, useToast } from '@/components/Toast';
import { ConfirmDialog, useConfirmDialog } from '@/components/ConfirmDialog';

export default function EntityPage() {
  const { toasts, addToast, removeToast } = useToast();
  const { isOpen, options, confirm, handleConfirm, handleCancel } = useConfirmDialog();
  
  const save = async (status: string) => {
    // Validation...
    
    // Ask for confirmation
    confirm(
      {
        title: view?.editing ? 'Update Entity' : 'Create Entity',
        message: view?.editing 
          ? `Are you sure you want to update "${payload.name}"?`
          : `Are you sure you want to create "${payload.name}"?`,
        confirmText: view?.editing ? 'Update' : 'Create',
        isDangerous: false, // Not red, just normal confirmation
      },
      async () => {
        try {
          setSaving(true);
          if (view?.editing) {
            await apiClient.updateEntity(org.id, view.editing.id, payload);
            addToast(`Entity "${payload.name}" updated successfully!`, 'success');
          } else {
            await apiClient.createEntity(org.id, payload);
            addToast(`Entity "${payload.name}" created successfully!`, 'success');
          }
          setView(null);
          await loadEntities(org.id);
        } catch (err) {
          const message = getErrorMessage(err, 'Failed to save entity');
          setFormError(message);
          addToast(message, 'error');
        } finally {
          setSaving(false);
        }
      }
    );
  };

  return (
    <>
      {/* Form JSX */}
      <ToastContainer toasts={toasts} onClose={removeToast} />
      <ConfirmDialog isOpen={isOpen} options={options} onConfirm={handleConfirm} onCancel={handleCancel} />
    </>
  );
}
```

### Save Button Click Handler
```typescript
<button
  onClick={() => save(form.status)}
  disabled={saving}
  className="px-6 py-2 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-700 disabled:opacity-50"
>
  {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create [Entity]'}
</button>
```

**Do NOT call API directly from button click.** Instead:
1. Button click → `save()`
2. `save()` → shows confirmation dialog
3. Dialog confirm → `handleConfirm()` → API call

### Toast Types
- **`success`:** Green background, checkmark icon (for create/update/delete)
- **`error`:** Red background, X icon (for validation errors, API errors)
- **`warning`:** Amber background (optional, for warnings)

### Save Confirmation Flow Diagram

```
User fills form
     ↓
User clicks "Create [Entity]" or "Save Changes" button
     ↓
Validation runs (check required fields, etc.)
     ↓
If validation fails → Show error message in form → STOP
     ↓
If validation passes → Show confirmation dialog
     ↓
Dialog: "Are you sure you want to [create/update] [name]?"
Buttons: [Cancel] [Create/Update]
     ↓
User clicks Cancel → Dialog closes → Form remains open
     ↓
User clicks Create/Update → Confirm callback fires → API call
     ↓
API Call
     ↓
Success? → Toast success + Close form + Reload list
Failure? → Toast error + Show error in form → Form remains open
```

**Key Points:**
- **Never** make API calls directly from button clicks
- **Always** validate before showing confirmation
- **Always** wrap API calls inside `confirm()` callback
- Validation errors should NOT show a confirmation dialog
- API errors should show a toast but keep the form open for edits

---

## 5. Confirmation Dialog Types

### Save Confirmation (isDangerous: false)
Used for **Create** and **Update** operations. Buttons are normal colors (gray Cancel, indigo Confirm).

```typescript
confirm(
  {
    title: view?.editing ? 'Update Entity' : 'Create Entity',
    message: view?.editing 
      ? `Are you sure you want to update "${payload.name}"?`
      : `Are you sure you want to create "${payload.name}"?`,
    confirmText: view?.editing ? 'Update' : 'Create',
    isDangerous: false,  // ← Normal colors
  },
  async () => { /* API call and success handling */ }
);
```

**Dialog appearance:**
- Title: "Create Entity" or "Update Entity"
- Message: Clear statement of what will happen
- Cancel button: Gray, left side
- Confirm button: Indigo (normal action color), right side

### Delete Confirmation (isDangerous: true)
Used for **Delete** operations. Confirm button is red to indicate a destructive action.

```typescript
confirm(
  {
    title: 'Delete Entity',
    message: `Are you sure you want to delete "${entity.name}"? This action cannot be undone.`,
    confirmText: 'Delete',
    isDangerous: true,  // ← Red confirm button
  },
  async () => { /* API call and success handling */ }
);
```

**Dialog appearance:**
- Title: "Delete [Entity]"
- Message: Clear warning that action cannot be undone
- Cancel button: Gray, left side
- Confirm button: Red, right side

### Decision with Comment (Reject, isDangerous: false)
Used when a decision must carry a reason that the other person sees, for example rejecting a correction or timesheet. The comment is entered in the same dialog as the decision, so there is no second step.

- Title: "Reject [item]?" (for example, "Reject correction?")
- Message: names the item and says the other person will see the comment
- Field: a textarea labelled "Comment", marked required with `*`, using `areaClass` (`rounded-lg`), with a helper line that states the minimum length
- Confirm button is disabled until the comment meets the minimum length. Confirm text is the verb (for example, "Reject"), in normal colours (indigo), not red. Red is for deletes only.
- Cancel button: Gray, left side. Closing with Cancel or Escape discards the comment.
- Validation errors show inline under the field, not as a second dialog.

This needs an optional input on `ConfirmDialog`; the current component only confirms. Example mockup:

![Reject dialog with comment](docs/time-attendance/mockups/png/A3b-reject-dialog.png)

---

## 6. Delete & Edit Actions

### List Table Actions Column
Display **Edit** and **Delete** icons inline in the Actions column:

```typescript
<td className="px-6 py-3 text-right flex items-center justify-end gap-2">
  <button
    onClick={() => openEdit(entity)}
    className="p-2 text-amber-600 hover:bg-amber-50 rounded-lg transition"
    title="Edit entity"
    aria-label="Edit entity"
  >
    ✎
  </button>
  <button
    onClick={() => handleDelete(entity)}
    className="p-2 text-gray-600 hover:bg-red-50 hover:text-red-600 rounded-lg transition"
    title="Delete entity"
    aria-label="Delete entity"
  >
    🗑
  </button>
</td>
```

### Icon Styling
- **Edit Icon (✎):** Amber text (`text-amber-600`), amber hover background (`hover:bg-amber-50`)
- **Delete Icon (🗑):** Gray text (`text-gray-600`), red hover on both background and text (`hover:bg-red-50 hover:text-red-600`)
- Both icons:** Medium padding (`p-2`), rounded corners (`rounded-lg`), smooth transition

### Delete Confirmation Dialog
```typescript
import { useConfirmDialog } from '@/components/ConfirmDialog';

export default function EntityPage() {
  const { isOpen, options, confirm, handleConfirm, handleCancel } = useConfirmDialog();

  const handleDelete = (entity: Entity) => {
    confirm(
      {
        title: 'Delete [Entity]',
        message: `Are you sure you want to delete "${entity.name}"? This action cannot be undone.`,
        confirmText: 'Delete',
        isDangerous: true,
      },
      async () => {
        try {
          await apiClient.deleteEntity(org!.id, entity.id);
          addToast('[Entity] deleted successfully!', 'success');
          await loadEntities(org!.id);
        } catch (err) {
          addToast(getErrorMessage(err, 'Failed to delete [entity]'), 'error');
        }
      }
    );
  };

  return (
    <>
      {/* Form/List JSX */}
      <ConfirmDialog isOpen={isOpen} options={options} onConfirm={handleConfirm} onCancel={handleCancel} />
    </>
  );
}
```

### Delete Dialog Properties
- **`isDangerous: true`:** Highlights the delete button in red
- **Title:** `Delete [Entity]`
- **Message:** Clearly state what will be deleted and that it cannot be undone
- **Confirm Button:** `Delete` (red)
- **Cancel Button:** `Cancel` (gray)

---

## 7. Status Display

### Status Badges
Display status with color-coded badges in the list table:

```typescript
const STATUS_STYLE: Record<string, string> = {
  Active: 'bg-green-50 text-green-700',
  Inactive: 'bg-gray-100 text-gray-600',
  Draft: 'bg-amber-50 text-amber-700',
};

<span
  className={`text-xs px-2 py-0.5 rounded-full font-medium ${
    STATUS_STYLE[status] || STATUS_STYLE.Inactive
  }`}
>
  {status}
</span>
```

### Status Selection in Form
Use **radio buttons** (not dropdown) for status selection:

```typescript
<div className="md:col-span-2">
  <span className={labelClass}>Status <Req /></span>
  <div className="flex gap-6 text-sm text-gray-800 pt-2">
    {['Active', 'Inactive', 'Draft'].map((s) => (
      <label key={s} className="flex items-center gap-2 cursor-pointer">
        <input
          type="radio"
          name="entity-status"
          checked={form.status === s}
          onChange={() => set('status', s)}
          className="accent-black w-4 h-4"
        />
        {s}
      </label>
    ))}
  </div>
</div>
```

---

## 8. Checkboxes & Radio Buttons

### Checkboxes
Used for boolean fields (requirements, toggles):
```typescript
<label className="flex items-center gap-2 text-sm text-gray-800 cursor-pointer">
  <input
    type="checkbox"
    checked={form.is_mandatory}
    onChange={(e) => set('is_mandatory', e.target.checked)}
    className="accent-indigo-600 w-4 h-4"
  />
  Mandatory
</label>
```

### Radio Buttons
Used for mutually exclusive options (Status, Scale):
```typescript
<label className="flex items-center gap-2 cursor-pointer">
  <input
    type="radio"
    name="group-name"
    checked={form.value === 'option'}
    onChange={() => set('value', 'option')}
    className="accent-black w-4 h-4"
  />
  Option Label
</label>
```

---

## 9. Error Handling

### Form Error Display
Show validation errors above the form:
```typescript
{formError && (
  <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
    {formError}
  </div>
)}
```

### API Errors
Catch and display errors from the backend:
```typescript
catch (err) {
  const message = getErrorMessage(err, 'Failed to save entity');
  setFormError(message);
  addToast(message, 'error');
}
```

---

## 10. Component Reusability

### SelectWithAdd Component
Path: `frontend/src/components/SelectWithAdd.tsx`

Reuse this component for all dropdown fields that should allow users to add custom values.

### Toast Component
Path: `frontend/src/components/Toast.tsx`

Always include toast notifications for user feedback on actions.

### ConfirmDialog Component
Path: `frontend/src/components/ConfirmDialog.tsx`

Always use for destructive actions (delete).

### DatePicker Component
Path: `frontend/src/components/DatePicker.tsx`

Use for all date fields with bilingual (AD/BS) support.

---

## 11. Checklist for New Forms

Before submitting a new form page, ensure:

- [ ] All text inputs use `rounded-lg` with `inputClass`
- [ ] All textareas use `rounded-lg` with `areaClass`
- [ ] All labels use `labelClass` and required fields have `<Req />`
- [ ] All hint text uses `hintClass`
- [ ] All dropdowns use `SelectWithAdd` component with appropriate `storageKey`
- [ ] Form is wrapped in a rounded card: `rounded-2xl`
- [ ] Form has header with title, breadcrumb, and status badge
- [ ] Form is organized into lettered sections (A, B, C, etc.)
- [ ] Form buttons: Cancel, [Save as Draft], [Create/Update]
- [ ] **Create button shows confirmation dialog before saving**
- [ ] **Update button shows confirmation dialog before saving**
- [ ] Confirmation dialog has proper title and message
- [ ] Save action shows success toast and reloads data
- [ ] Error handling with form error display and error toast
- [ ] **Delete button shows ConfirmDialog with dangerous styling (red)**
- [ ] Delete action shows success toast and reloads data
- [ ] Actions column shows inline Edit (amber ✎) and Delete (gray 🗑) icons
- [ ] Edit icon has amber hover background and amber text
- [ ] Delete icon has red hover background and red text on hover
- [ ] Status field uses radio buttons (not dropdown)
- [ ] All buttons use `rounded-lg` (not `rounded-full`)
- [ ] Form uses indigo colors: `focus:ring-indigo-500`, `bg-indigo-600`, `text-indigo-600`
- [ ] Data list table shows status badges with color styling
- [ ] Data list table shows row count in footer

---

## 12. Color Palette

| Element | Color | Tailwind |
|---------|-------|----------|
| Primary button (Save/Create) | Indigo | `bg-indigo-600 hover:bg-indigo-700` |
| Secondary button (Draft) | Indigo outline | `border border-indigo-500 text-indigo-600` |
| Cancel button | Gray outline | `border border-gray-300 text-gray-700` |
| Delete button | Red | `text-red-600 hover:bg-red-50` |
| Input focus | Indigo ring | `focus:ring-indigo-500` |
| Status: Active | Green | `bg-green-50 text-green-700` |
| Status: Inactive | Gray | `bg-gray-100 text-gray-600` |
| Status: Draft | Amber | `bg-amber-50 text-amber-700` |
| New Record badge | Green | `bg-green-50 text-green-700` |
| Editing badge | Amber | `bg-amber-50 text-amber-700` |
| Required indicator | Red | `text-red-500` |

---

## 13. Example Form Implementation

Refer to these completed pages as templates:
- **Skills:** `frontend/src/app/settings/organization/skills/page.tsx`
- **Job Profile:** `frontend/src/app/settings/organization/job-profile/page.tsx`
- **Division:** `frontend/src/app/settings/organization/divisions/page.tsx`
- **Company Info:** `frontend/src/components/CompanyProfileFields.tsx`

---

## 14. API Integration

All backend DTOs should include:
- Validation decorators (`@IsNotEmpty`, `@MaxLength`, `@IsIn`, etc.)
- Clear error messages
- Support for unique constraint validation (avoid duplicates by code/name)

Backend service methods should:
- Validate organization exists
- Validate unique constraints
- Use proper HTTP status codes (400 for validation, 404 for not found, 500 for server errors)
- Return consistent response format

---

**Last Updated:** 2026-12-27
**Version:** 1.0
