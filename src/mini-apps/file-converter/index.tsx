"use client"

import { useState, useCallback, useRef, useEffect, useMemo } from "react"
import { FileText, Image as ImageIcon } from "lucide-react"
import {
  convertFile,
  getAvailableTargets,
  getExtension,
  getFileCategory,
  isValidFile,
  MAX_FILE_SIZE,
  formatFileSize,
  revokeBlobUrl,
  type FileConversionResult,
  type FileConversionError,
} from "./converter"

interface ConvertedFile {
  id: string
  originalFile: File
  result: FileConversionResult
  objectUrl: string
  downloaded: boolean
}

export default function FileConverter() {
  const [files, setFiles] = useState<File[]>([])
  const [convertedFiles, setConvertedFiles] = useState<ConvertedFile[]>([])
  const [converting, setConverting] = useState(false)
  const [error, setError] = useState<FileConversionError | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [selectedFormat, setSelectedFormat] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const convertedFilesRef = useRef<ConvertedFile[]>([])

  useEffect(() => {
    convertedFilesRef.current = convertedFiles
  }, [convertedFiles])

  // Revoke remaining object URLs only when the component unmounts
  useEffect(() => {
    return () => {
      convertedFilesRef.current.forEach((cf) => revokeBlobUrl(cf.objectUrl))
    }
  }, [])

  const availableTargets = useMemo(() => {
    if (files.length === 0) return []
    return getAvailableTargets(files[0].type)
  }, [files])

  const handleUploadClick = useCallback(() => {
    fileInputRef.current?.click()
  }, [])

  const handleDropzoneKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault()
        handleUploadClick()
      }
    },
    [handleUploadClick]
  )

  const processFiles = useCallback(
    (newFiles: File[]) => {
      setError(null)
      setSuccess(null)

      const existingCategory =
        files.length > 0 ? getFileCategory(files[0].type) : null
      let batchCategory = existingCategory
      const validFiles: File[] = []
      let firstError: FileConversionError | null = null

      for (const file of newFiles) {
        const validationError = isValidFile(file)
        if (validationError) {
          if (!firstError) firstError = validationError
          continue
        }

        const fileCategory = getFileCategory(file.type)
        if (!batchCategory) {
          batchCategory = fileCategory
        } else if (fileCategory !== batchCategory) {
          if (!firstError) {
            firstError = {
              code: "MIXED_CATEGORY",
              message:
                "Semua file dalam satu antrean harus berasal dari kategori yang sama (gambar, teks, atau data).",
            }
          }
          continue
        }

        validFiles.push(file)
      }

      if (firstError) {
        setError(firstError)
      }

      if (validFiles.length > 0) {
        setFiles((prev) => [...prev, ...validFiles])
        const targets = getAvailableTargets(validFiles[0].type)
        if (targets.length > 0 && !selectedFormat) {
          setSelectedFormat(targets[0])
        }
      }
    },
    [files, selectedFormat]
  )

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault()
      e.stopPropagation()
      processFiles(Array.from(e.dataTransfer.files))
    },
    [processFiles]
  )

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
  }, [])

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (!e.target.files) return
      processFiles(Array.from(e.target.files))
      e.target.value = ""
    },
    [processFiles]
  )

  const removeFile = useCallback((index: number) => {
    setFiles((prev) => {
      const next = prev.filter((_, i) => i !== index)
      if (next.length === 0) {
        setSelectedFormat(null)
        setError(null)
        setSuccess(null)
      }
      return next
    })
  }, [])

  const clearAll = useCallback(() => {
    convertedFiles.forEach((cf) => revokeBlobUrl(cf.objectUrl))
    setFiles([])
    setConvertedFiles([])
    setSelectedFormat(null)
    setError(null)
    setSuccess(null)
  }, [convertedFiles])

  const convertAll = async () => {
    if (files.length === 0 || !selectedFormat) return

    setConverting(true)
    setError(null)
    setSuccess(null)

    const results: ConvertedFile[] = []

    for (let i = 0; i < files.length; i++) {
      try {
        const result = await convertFile(files[i], selectedFormat)
        const objectUrl = URL.createObjectURL(result.blob)
        results.push({
          id: `${Date.now()}-${i}`,
          originalFile: files[i],
          result,
          objectUrl,
          downloaded: false,
        })
      } catch (err) {
        setError(
          err instanceof Error
            ? { code: "CONVERSION_ERROR", message: err.message }
            : { code: "CONVERSION_ERROR", message: "Gagal mengonversi file." }
        )
      }
    }

    setConvertedFiles((prev) => [...prev, ...results])
    setConverting(false)

    if (results.length > 0) {
      setSuccess(`${results.length} file berhasil dikonversi.`)
    }
  }

  const downloadFile = (id: string) => {
    const cf = convertedFiles.find((f) => f.id === id)
    if (!cf) return

    const a = document.createElement("a")
    a.href = cf.objectUrl
    a.download = cf.result.fileName
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)

    setConvertedFiles((prev) =>
      prev.map((f) => (f.id === id ? { ...f, downloaded: true } : f))
    )
  }

  const removeConvertedFile = (id: string) => {
    const cf = convertedFiles.find((f) => f.id === id)
    if (cf) {
      revokeBlobUrl(cf.objectUrl)
    }
    setConvertedFiles((prev) => prev.filter((f) => f.id !== id))
  }

  const hasValidFiles = files.length > 0 && availableTargets.length > 0

  return (
    <div className="space-y-8">
      {error && (
        <div
          role="alert"
          className="rounded-[var(--yh-radius-control)] border border-red-200 bg-red-50/80 p-4 dark:border-red-900/50 dark:bg-red-900/20"
        >
          <p className="text-sm text-red-700 dark:text-red-300">
            {error.message}
          </p>
        </div>
      )}

      {success && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-[var(--yh-radius-control)] border border-[var(--yh-accent)]/30 bg-[var(--yh-accent-soft)] p-4"
        >
          <p className="text-sm font-medium text-[var(--yh-accent-text)]">
            {success}
          </p>
        </div>
      )}

      {/* Upload Dropzone */}
      <div
        role="button"
        tabIndex={0}
        aria-label="Pilih atau seret file untuk dikonversi"
        onKeyDown={handleDropzoneKeyDown}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onClick={handleUploadClick}
        className="cursor-pointer rounded-[var(--yh-radius-card)] border-2 border-dashed border-[var(--yh-border-strong)] bg-[var(--yh-bg-secondary)]/40 p-8 text-center transition-colors duration-[var(--yh-duration)] hover:border-[var(--yh-accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)] md:p-10"
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/png,image/jpeg,image/webp,text/plain,text/markdown,.md,text/csv,.csv,application/json,.json"
          onChange={handleFileInput}
          className="sr-only"
          tabIndex={-1}
        />
        <div className="flex flex-col items-center justify-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]">
            <svg
              width="28"
              height="28"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
              className="stroke-current"
            >
              <path
                d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <polyline
                points="17 8 12 3 7 8"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <line
                x1="12"
                y1="3"
                x2="12"
                y2="15"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <p className="mb-1.5 text-base font-semibold text-[var(--yh-text-primary)]">
            Seret file ke sini atau klik untuk memilih
          </p>
          <p className="text-sm text-[var(--yh-text-secondary)]">
            Dukungan: PNG, JPG, WEBP, TXT, MD, CSV, JSON
          </p>
          <p className="mt-2 text-xs text-[var(--yh-text-muted)]">
            Maksimum {Math.floor(MAX_FILE_SIZE / (1024 * 1024))} MB per file •
            Diproses 100% lokal di browser
          </p>
        </div>
      </div>

      {/* Selected File List */}
      {files.length > 0 && (
        <div>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-bold text-[var(--yh-text-primary)]">
              File yang Dipilih ({files.length})
            </h2>
            <button
              type="button"
              onClick={clearAll}
              className="text-sm font-medium text-[var(--yh-text-secondary)] transition-colors hover:text-[var(--yh-accent-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
            >
              Hapus Semua
            </button>
          </div>
          <div className="space-y-2.5">
            {files.map((file, index) => (
              <div
                key={`${file.name}-${file.size}-${index}`}
                className="flex items-center justify-between gap-3 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/50 px-4 py-3"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]">
                    {getFileCategory(file.type) === "image" ? (
                      <ImageIcon aria-hidden="true" className="h-4 w-4" />
                    ) : (
                      <FileText aria-hidden="true" className="h-4 w-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[var(--yh-text-primary)]">
                      {file.name}
                    </p>
                    <p className="text-xs text-[var(--yh-text-muted)]">
                      {formatFileSize(file.size)} • {file.type || "unknown"}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => removeFile(index)}
                  className="shrink-0 rounded-md p-1.5 text-red-600 transition-colors hover:bg-red-500/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 dark:text-red-400"
                  aria-label={`Hapus ${file.name}`}
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden="true"
                    className="stroke-current"
                  >
                    <path
                      d="M18 6L6 18M6 6l12 12"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Target Format Selection */}
      {hasValidFiles && (
        <div>
          <h2 className="mb-3 text-base font-bold text-[var(--yh-text-primary)]">
            Format Tujuan
          </h2>
          <div className="flex flex-wrap gap-2">
            {availableTargets.map((mime) => {
              const ext = getExtension(mime)
              const isSelected = selectedFormat === mime
              return (
                <button
                  key={mime}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedFormat(mime)}
                  className={`rounded-[var(--yh-radius-control)] border px-4 py-2 text-sm font-medium transition-colors duration-[var(--yh-duration)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)] ${
                    isSelected
                      ? "border-[var(--yh-accent)] bg-[var(--yh-btn-primary-bg)] text-[var(--yh-btn-primary-fg)]"
                      : "border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/40 text-[var(--yh-text-secondary)] hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent-text)]"
                  }`}
                >
                  {ext.toUpperCase()}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Convert Button */}
      {hasValidFiles && selectedFormat && (
        <div>
          <button
            type="button"
            onClick={convertAll}
            disabled={converting}
            className="flex w-full items-center justify-center gap-2 rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] py-3.5 text-sm font-semibold text-[var(--yh-btn-primary-fg)] transition-colors duration-[var(--yh-duration)] hover:bg-[var(--yh-btn-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {converting ? (
              <>
                <span
                  aria-hidden="true"
                  className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
                />
                <span>Mengonversi...</span>
              </>
            ) : (
              `Konversi Semua (${files.length} file)`
            )}
          </button>
        </div>
      )}

      {/* Converted Files */}
      {convertedFiles.length > 0 && (
        <div>
          <h2 className="mb-3 text-base font-bold text-[var(--yh-text-primary)]">
            Hasil Konversi ({convertedFiles.length})
          </h2>
          <div className="space-y-2.5">
            {convertedFiles.map((cf) => (
              <div
                key={cf.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--yh-radius-control)] border border-[var(--yh-border-surface)] bg-[var(--yh-bg-secondary)]/40 px-4 py-3.5"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[var(--yh-accent-soft)] text-[var(--yh-accent-text)]">
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      aria-hidden="true"
                      className="stroke-current"
                    >
                      <path
                        d="M20 6L9 17l-5-5"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-[var(--yh-text-primary)]">
                      {cf.result.fileName}
                    </p>
                    <p className="text-xs text-[var(--yh-text-muted)]">
                      {formatFileSize(cf.result.blob.size)} •{" "}
                      {cf.result.mimeType}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => downloadFile(cf.id)}
                    className="rounded-[var(--yh-radius-control)] bg-[var(--yh-btn-primary-bg)] px-4 py-2 text-xs font-semibold text-[var(--yh-btn-primary-fg)] transition-colors hover:bg-[var(--yh-btn-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--yh-accent)]"
                  >
                    {cf.downloaded ? "Unduh Lagi" : "Unduh"}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeConvertedFile(cf.id)}
                    className="rounded-md p-2 text-red-600 transition-colors hover:bg-red-500/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 dark:text-red-400"
                    aria-label={`Hapus ${cf.result.fileName}`}
                  >
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      aria-hidden="true"
                      className="stroke-current"
                    >
                      <path
                        d="M18 6L6 18M6 6l12 12"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {files.length === 0 && convertedFiles.length === 0 && (
        <p className="text-center text-sm text-[var(--yh-text-muted)]">
          Mulai dengan mengunggah file untuk dikonversi.
        </p>
      )}
    </div>
  )
}
