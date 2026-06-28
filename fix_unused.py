import os

def replace_in_file(filepath, old_text, new_text):
    if not os.path.exists(filepath): return
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()
    if old_text in content:
        content = content.replace(old_text, new_text)
        with open(filepath, 'w', encoding='utf-8') as f:
            f.write(content)
        print(f"Fixed: {filepath}")

# 1. reports/page.tsx
replace_in_file('admin-web/src/app/admin/reports/page.tsx', 
                "import { FileText, Download, FileSpreadsheet } from 'lucide-react';", 
                "import { FileText, FileSpreadsheet } from 'lucide-react';")

# 2. sessions/[id]/page.tsx
replace_in_file('admin-web/src/app/admin/sessions/[id]/page.tsx', 
                "import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';", 
                "import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';")
replace_in_file('admin-web/src/app/admin/sessions/[id]/page.tsx', 
                "import { ArrowLeft, CheckCircle2, XCircle, AlertTriangle, Clock } from 'lucide-react';", 
                "import { ArrowLeft, CheckCircle2, XCircle, AlertTriangle } from 'lucide-react';")

# 3. sessions/page.tsx
replace_in_file('admin-web/src/app/admin/sessions/page.tsx', 
                "} catch (e) {", 
                "} catch {")

# 4. students/page.tsx
replace_in_file('admin-web/src/app/admin/students/page.tsx', 
                "import { Users, UserCheck, UserX, Plus, Edit, ShieldAlert, KeyRound, CheckCircle2, Copy, Download, Printer, Trash2, ClipboardList } from 'lucide-react';", 
                "import { Users, UserCheck, Plus, Edit, ShieldAlert, KeyRound, CheckCircle2, Copy, Download, Printer, Trash2, ClipboardList } from 'lucide-react';")
replace_in_file('admin-web/src/app/admin/students/page.tsx', 
                "} catch (e) {", 
                "} catch {")

# 5. subjects/EditSubjectModal.tsx
replace_in_file('admin-web/src/app/admin/subjects/EditSubjectModal.tsx', 
                "const { register, handleSubmit, control, formState: { errors, isSubmitting }, reset, setValue } = useForm<EditSubjectFormData>({", 
                "const { register, handleSubmit, control, formState: { errors }, reset, setValue } = useForm<EditSubjectFormData>({")

# 6. subjects/page.tsx
replace_in_file('admin-web/src/app/admin/subjects/page.tsx', 
                "} catch (e) {", 
                "} catch {")

# 7. Sidebar.tsx
replace_in_file('admin-web/src/components/layout/Sidebar.tsx', 
                "BarChart3, \n  FileText,", 
                "FileText,")
replace_in_file('admin-web/src/components/layout/Sidebar.tsx', 
                "BarChart3,\r\n  FileText,", 
                "FileText,")

# 8. BulkSuccessModal.tsx
replace_in_file('admin-web/src/components/shared/BulkSuccessModal.tsx', 
                "  role, \n  identifierLabel", 
                "  identifierLabel")
replace_in_file('admin-web/src/components/shared/BulkSuccessModal.tsx', 
                "  role, \r\n  identifierLabel", 
                "  identifierLabel")
replace_in_file('admin-web/src/components/shared/BulkSuccessModal.tsx', 
                "  role,\n  identifierLabel", 
                "  identifierLabel")
replace_in_file('admin-web/src/components/shared/BulkSuccessModal.tsx', 
                "  role,\r\n  identifierLabel", 
                "  identifierLabel")

# 9. adminService.ts
replace_in_file('admin-web/src/services/adminService.ts', 
                "([_, v]) => v !== undefined", 
                "(entry) => entry[1] !== undefined")

# 10. printCredentialSlip.ts
replace_in_file('admin-web/src/utils/printCredentialSlip.ts', 
                "dataArray.map((data, index) => `", 
                "dataArray.map((data) => `")

# 11. CreateStudentModal.tsx unused state
replace_in_file('admin-web/src/app/admin/students/CreateStudentModal.tsx', 
                "const [showPassword, setShowPassword] = useState(false);", 
                "")

# React Compiler Suppressions
replace_in_file('admin-web/src/app/admin/students/CreateStudentModal.tsx',
                "<SelectValue placeholder=\"Select department\">\n                  {watch('department_id')",
                "<SelectValue placeholder=\"Select department\">\n                  {/* eslint-disable-next-line react-hooks/incompatible-library */}\n                  {watch('department_id')")
replace_in_file('admin-web/src/app/admin/students/CreateStudentModal.tsx',
                "<SelectValue placeholder=\"Select class\">\n                  {watch('class_id')",
                "<SelectValue placeholder=\"Select class\">\n                  {/* eslint-disable-next-line react-hooks/incompatible-library */}\n                  {watch('class_id')")
replace_in_file('admin-web/src/app/admin/students/EditStudentModal.tsx',
                "<SelectValue placeholder=\"Select class\">\n                  {watch('class_id')",
                "<SelectValue placeholder=\"Select class\">\n                  {/* eslint-disable-next-line react-hooks/incompatible-library */}\n                  {watch('class_id')")
replace_in_file('admin-web/src/components/shared/DataTable.tsx',
                "}: DataTableProps<TData, TValue>) {\n  const table = useReactTable({",
                "}: DataTableProps<TData, TValue>) {\n  // eslint-disable-next-line react-hooks/incompatible-library\n  const table = useReactTable({")

print("Done")
