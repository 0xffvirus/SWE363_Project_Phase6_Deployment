/*
  Resume upload on the profile page (FR-S1, FR-AI1).
  The server stores the PDF and sets its analysis status ('analysed', 'pending' or 'unreadable').
*/
import { useState } from 'react'
import { CheckCircle2, Clock, FileText, Upload } from 'lucide-react'
import { useAuth } from '../../../context/authContext'
import { useToast } from '../../../context/toastContext'
import { useAiStatus } from '../../../hooks/useAiStatus'
import { api } from '../../../lib/api'
import { RULES } from '../../../lib/constants'
import { formatDate } from '../../../lib/format'
import { Alert, Button, FileUpload, Spinner } from '../../../components/ui'

export default function ResumeSection({ profile }) {
  const { setProfile } = useAuth()
  const toast = useToast()
  const { aiAvailable } = useAiStatus()
  const [replacing, setReplacing] = useState(false)
  const [uploading, setUploading] = useState(false)
  const resume = profile.resume

  const onFile = async (file, dataUrl) => {
    setUploading(true)
    try {
      setProfile(await api.put('/students/me/resume', { fileName: file.name, dataUrl }))
      setReplacing(false)
      toast.success('Resume uploaded.')
    } catch (err) {
      toast.error(err.message)
    } finally {
      setUploading(false)
    }
  }

  const upload = uploading ? (
    <Spinner label="Uploading your resume" />
  ) : (
    <FileUpload
      accept={['application/pdf']}
      maxSizeMB={RULES.RESUME_MAX_MB}
      typeError="Please upload a PDF under 5 MB."
      helper={`PDF only, up to ${RULES.RESUME_MAX_MB} MB`}
      onFile={onFile}
      onError={(message) => toast.error(message)}
    />
  )

  if (!resume) return upload

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-4 rounded-xl border border-primary/20 bg-primary-soft/40 p-4 sm:flex-row sm:items-center">
        <div className="grid size-11 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary">
          <FileText className="size-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-ink">{resume.fileName}</p>
          <p className="mt-0.5 text-[11px] text-muted">PDF · Uploaded {formatDate(resume.uploadedAt)}</p>
          <div className="mt-1.5 text-xs">
            {resume.status === 'analysed' && (
              <span className="flex items-center gap-1.5 font-semibold text-primary">
                <CheckCircle2 className="size-3.5" /> Resume analysed
              </span>
            )}
            {resume.status === 'pending' &&
              (aiAvailable ? (
                <Spinner label="Analysis pending" className="text-xs" />
              ) : (
                <span className="flex items-center gap-1.5 font-medium text-warning">
                  <Clock className="size-3.5" /> Analysis pending - we&apos;ll analyse it when the service is back.
                </span>
              ))}
            {resume.status === 'unreadable' && <span className="font-medium text-danger">Couldn&apos;t read this file</span>}
          </div>
        </div>
        <Button variant="secondary" icon={Upload} onClick={() => setReplacing((r) => !r)} className="sm:shrink-0">
          {replacing ? 'Cancel' : 'Replace file'}
        </Button>
      </div>

      {resume.status === 'unreadable' && (
        <Alert tone="danger" title="We couldn't read your resume. Try a text-based PDF.">
          Scanned files can't be analysed. Export your resume as a PDF from a text editor and upload it again.
        </Alert>
      )}

      {replacing && upload}
    </div>
  )
}
