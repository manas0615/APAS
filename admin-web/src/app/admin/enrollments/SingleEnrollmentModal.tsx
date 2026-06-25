import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getEnrollmentBuckets, bulkAssignEnrollments } from '@/services/enrollmentService';
import { adminService } from '@/services/adminService';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

interface SingleEnrollmentModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function SingleEnrollmentModal({ isOpen, onClose }: SingleEnrollmentModalProps) {
  const queryClient = useQueryClient();
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [semester, setSemester] = useState<number>(1);
  const [academicYear, setAcademicYear] = useState<string>('2026-27');
  const [enrollmentType, setEnrollmentType] = useState<string>('REGULAR');
  const [selectedSubjectIds, setSelectedSubjectIds] = useState<string[]>([]);

  const { data: studentsData } = useQuery({
    queryKey: ['all-students-dropdown'],
    queryFn: () => adminService.getStudents({ limit: 1000 }),
    enabled: isOpen,
  });

  const students = studentsData?.data || [];
  const selectedStudent = students.find((s: any) => s.id === selectedStudentId);

  const { data: bucketSubjects, isLoading } = useQuery({
    queryKey: ['enrollment-buckets', selectedStudent?.department_id, semester],
    queryFn: () => getEnrollmentBuckets(selectedStudent?.department_id, semester),
    enabled: isOpen && !!selectedStudent,
  });

  const mutation = useMutation({
    mutationFn: bulkAssignEnrollments,
    onSuccess: () => {
      toast.success('Successfully added enrollment');
      queryClient.invalidateQueries({ queryKey: ['global-enrollments'] });
      onClose();
    },
    onError: () => toast.error('Failed to add enrollment')
  });

  const handleSubmit = () => {
    if (!selectedStudentId) return;
    mutation.mutate({
      student_ids: [selectedStudentId],
      subject_ids: selectedSubjectIds,
      enrollment_type: enrollmentType,
      academic_year: academicYear,
      semester_at_enrollment: semester,
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-3xl flex flex-col max-h-[90vh]">
        <div className="flex justify-between items-center px-6 py-4 border-b">
          <h2 className="text-xl font-bold">Add Single Enrollment</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">&times;</button>
        </div>
        
        <div className="p-6 overflow-y-auto flex-1">
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">Select Student</label>
            <select 
              value={selectedStudentId} 
              onChange={(e) => { setSelectedStudentId(e.target.value); setSelectedSubjectIds([]); }} 
              className="w-full border rounded-md p-2"
            >
              <option value="">-- Select a Student --</option>
              {students.map((s: any) => (
                <option key={s.id} value={s.id}>{s.full_name} ({s.prn})</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Academic Year</label>
              <input type="text" value={academicYear} onChange={(e) => setAcademicYear(e.target.value)} className="w-full border rounded-md p-2" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Semester</label>
              <select value={semester} onChange={(e) => setSemester(Number(e.target.value))} className="w-full border rounded-md p-2">
                {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>Semester {s}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Enrollment Type</label>
              <select value={enrollmentType} onChange={(e) => setEnrollmentType(e.target.value)} className="w-full border rounded-md p-2">
                <option value="REGULAR">Regular</option>
                <option value="ELECTIVE">Elective</option>
                <option value="OPEN_ELECTIVE">Open Elective</option>
                <option value="HONORS">Honors</option>
                <option value="MINOR">Minor</option>
                <option value="BACKLOG">Backlog</option>
                <option value="REPEATER">Repeater</option>
              </select>
            </div>
          </div>

          <div className="mt-4 border rounded-md overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Select</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Code</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {!selectedStudentId ? (
                  <tr><td colSpan={4} className="p-4 text-center text-gray-500">Please select a student first</td></tr>
                ) : isLoading ? (
                  <tr><td colSpan={4} className="p-4 text-center text-gray-500">Loading subjects...</td></tr>
                ) : bucketSubjects?.length === 0 ? (
                  <tr><td colSpan={4} className="p-4 text-center text-gray-500">No subjects found for this semester.</td></tr>
                ) : bucketSubjects?.map(subj => (
                  <tr key={subj.id} className="hover:bg-gray-50">
                    <td className="px-4 py-2">
                      <input 
                        type="checkbox" 
                        checked={selectedSubjectIds.includes(subj.id)}
                        onChange={(e) => {
                          if (e.target.checked) setSelectedSubjectIds([...selectedSubjectIds, subj.id]);
                          else setSelectedSubjectIds(selectedSubjectIds.filter(id => id !== subj.id));
                        }}
                      />
                    </td>
                    <td className="px-4 py-2 text-sm">{subj.subject_code}</td>
                    <td className="px-4 py-2 text-sm">{subj.subject_name}</td>
                    <td className="px-4 py-2 text-sm">
                      <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-100 text-blue-800">
                        {subj.subject_type}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="px-6 py-4 border-t bg-gray-50 flex justify-end gap-3 rounded-b-lg">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button 
            onClick={handleSubmit} 
            disabled={mutation.isPending || selectedSubjectIds.length === 0 || !selectedStudentId}
            className="bg-blue-600 text-white hover:bg-blue-700"
          >
            {mutation.isPending ? 'Enrolling...' : `Assign ${selectedSubjectIds.length} Subjects`}
          </Button>
        </div>
      </div>
    </div>
  );
}
