import { apiClient } from '../api/client';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';

export const exportService = {
  downloadFacultyStudentsCsv: async () => {
    try {
      const response = await apiClient.get('/export/faculty/students/csv', {
        responseType: 'text',
      });
      
      const fileUri = FileSystem.documentDirectory + `faculty_students_analytics_${Date.now()}.csv`;
      await FileSystem.writeAsStringAsync(fileUri, response.data, {
        encoding: FileSystem.EncodingType.UTF8,
      });

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(fileUri, {
          mimeType: 'text/csv',
          dialogTitle: 'Share Analytics CSV',
        });
      }
    } catch (e) {
      console.error('Failed to export CSV', e);
      throw e;
    }
  },

  downloadSessionAttendanceCsv: async (sessionId: string) => {
    try {
      const response = await apiClient.get(`/export/faculty/sessions/${sessionId}/csv`, {
        responseType: 'text',
      });
      
      const fileUri = FileSystem.documentDirectory + `session_attendance_${sessionId}_${Date.now()}.csv`;
      await FileSystem.writeAsStringAsync(fileUri, response.data, {
        encoding: FileSystem.EncodingType.UTF8,
      });

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(fileUri, {
          mimeType: 'text/csv',
          dialogTitle: 'Share Session Attendance CSV',
        });
      }
    } catch (e) {
      console.error('Failed to export CSV', e);
      throw e;
    }
  },
};
