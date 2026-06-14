import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { CheckCircle2, Download, AlertTriangle, Printer } from 'lucide-react';
import { printBulkCredentialSlips, CredentialSlipData } from '@/utils/printCredentialSlip';
import { toast } from 'sonner';

interface BulkSuccessModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  data: any[];
  role: 'Student' | 'Faculty';
  identifierLabel: string;
  importedCount?: number;
  failedCount?: number;
  errors?: string[];
}

export function BulkSuccessModal({ 
  isOpen, 
  onClose, 
  title, 
  data, 
  role, 
  identifierLabel,
  importedCount,
  failedCount,
  errors = []
}: BulkSuccessModalProps) {
  
  const handleDownload = () => {
    if (!data || data.length === 0) {
      toast.error('No credentials to download');
      return;
    }
    const formattedData: CredentialSlipData[] = data.map((item: any) => ({
      name: item.name,
      role: identifierLabel === 'PRN' ? 'Student' : 'Faculty',
      identifierLabel: identifierLabel as 'PRN' | 'Faculty Code',
      identifier: item.identifier,
      temporaryPassword: item.temporary_password
    }));
    printBulkCredentialSlips(formattedData);
    toast.success('Bulk credential slips printed/downloaded');
  };

  const hasImportStats = importedCount !== undefined;
  const isPartialSuccess = hasImportStats && failedCount! > 0;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col items-center justify-center space-y-4 py-4">
          {isPartialSuccess ? (
             <AlertTriangle className="w-16 h-16 text-amber-500" />
          ) : (
             <CheckCircle2 className="w-16 h-16 text-emerald-500" />
          )}
          
          <div className="text-center w-full">
            {hasImportStats ? (
              <div className="flex justify-around bg-slate-50 p-4 rounded-lg border mb-4">
                <div className="text-center">
                  <div className="text-2xl font-bold text-emerald-600">{importedCount}</div>
                  <div className="text-xs text-slate-500 font-medium">SUCCESSFUL</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-amber-600">{failedCount}</div>
                  <div className="text-xs text-slate-500 font-medium">FAILED</div>
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground mt-2 font-medium">
                Successfully processed {data.length} users.
              </p>
            )}

            {errors.length > 0 && (
              <div className="text-left bg-amber-50 border border-amber-200 p-3 rounded-md mt-2 max-h-32 overflow-y-auto">
                <p className="text-xs font-semibold text-amber-800 mb-1">Errors Details:</p>
                <ul className="list-disc pl-4 text-xs text-amber-700">
                  {errors.map((err, i) => (
                    <li key={i}>{err}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          
          <div className="w-full pt-4 border-t border-dashed">
            <h3 className="text-sm font-semibold mb-2 text-center">Credential Slips ({data.length})</h3>
            <div className="flex w-full gap-2">
              <Button 
                className="flex-1" 
                variant="outline"
                onClick={handleDownload}
                disabled={data.length === 0}
              >
                <Printer className="w-4 h-4 mr-2" />
                Print Slips
              </Button>
              <Button 
                className="flex-1 bg-blue-600 hover:bg-blue-700" 
                onClick={handleDownload}
                disabled={data.length === 0}
              >
                <Download className="w-4 h-4 mr-2" />
                Download PDF
              </Button>
            </div>
          </div>
          <p className="text-xs text-red-600 font-bold text-center bg-red-50 p-2 rounded w-full border border-red-200">
            SECURITY WARNING: You must download these passwords NOW. They will be permanently lost when you close this window.
          </p>
          <Button className="w-full" variant="secondary" onClick={onClose}>
            Close Window & Erase Passwords
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
