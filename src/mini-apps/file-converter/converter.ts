export type FileConversionResult = {
  blob: Blob
  fileName: string
  mimeType: string
}

export type FileConversionError = {
  code: string
  message: string
}

export const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10 MB

export const SUPPORTED_IMAGE_FORMATS = ["image/png", "image/jpeg", "image/webp"]
export const SUPPORTED_TEXT_FORMATS = ["text/plain", "text/markdown"]
export const SUPPORTED_DATA_FORMATS = ["text/csv", "application/json"]

export const IMAGE_EXTENSIONS: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
}

export const TEXT_EXTENSIONS: Record<string, string> = {
  "text/plain": "txt",
  "text/markdown": "md",
}

export const DATA_EXTENSIONS: Record<string, string> = {
  "text/csv": "csv",
  "application/json": "json",
}

export function getFileCategory(mimeType: string): "image" | "text" | "data" | "unsupported" {
  if (SUPPORTED_IMAGE_FORMATS.includes(mimeType)) return "image"
  if (SUPPORTED_TEXT_FORMATS.includes(mimeType)) return "text"
  if (SUPPORTED_DATA_FORMATS.includes(mimeType)) return "data"
  return "unsupported"
}

export function getAvailableTargets(sourceMimeType: string): string[] {
  const category = getFileCategory(sourceMimeType)
  if (category === "image") return SUPPORTED_IMAGE_FORMATS
  if (category === "text") return SUPPORTED_TEXT_FORMATS
  if (category === "data") return SUPPORTED_DATA_FORMATS
  return []
}

export function isValidFile(file: File): FileConversionError | null {
  if (file.size === 0) {
    return { code: "EMPTY_FILE", message: "File kosong tidak dapat dikonversi." }
  }
  if (file.size > MAX_FILE_SIZE) {
    return {
      code: "FILE_TOO_LARGE",
      message: `File terlalu besar. Maksimum ${(MAX_FILE_SIZE / (1024 * 1024)).toFixed(0)} MB.`,
    }
  }
  const category = getFileCategory(file.type)
  if (category === "unsupported") {
    return {
      code: "UNSUPPORTED_FORMAT",
      message: `Format file "${file.type}" tidak didukung.`,
    }
  }
  return null
}

export function getBaseFileName(fileName: string): string {
  const lastDotIndex = fileName.lastIndexOf(".")
  if (lastDotIndex <= 0) return fileName
  return fileName.slice(0, lastDotIndex)
}

export async function convertFile(
  file: File,
  targetMimeType: string
): Promise<FileConversionResult> {
  const sourceCategory = getFileCategory(file.type)
  const targetCategory = getFileCategory(targetMimeType)

  if (sourceCategory !== targetCategory) {
    throw new Error("Tidak dapat mengonversi antar kategori file yang berbeda.")
  }

  if (sourceCategory === "image") {
    return convertImage(file, targetMimeType)
  }

  if (sourceCategory === "text") {
    return convertText(file, targetMimeType)
  }

  if (sourceCategory === "data") {
    return convertData(file, targetMimeType)
  }

  throw new Error("Kategori file tidak didukung.")
}

function convertImage(file: File, targetMimeType: string): Promise<FileConversionResult> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(file)

    img.onload = () => {
      const canvas = document.createElement("canvas")
      canvas.width = img.naturalWidth
      canvas.height = img.naturalHeight
      const ctx = canvas.getContext("2d")
      if (!ctx) {
        URL.revokeObjectURL(url)
        reject(new Error("Tidak dapat membuat canvas untuk konversi gambar."))
        return
      }

      // For JPEG target, fill with white background to handle transparency
      if (targetMimeType === "image/jpeg") {
        ctx.fillStyle = "#ffffff"
        ctx.fillRect(0, 0, canvas.width, canvas.height)
      }

      ctx.drawImage(img, 0, 0)

      const quality = 0.92
      canvas.toBlob(
        (blob) => {
          URL.revokeObjectURL(url)
          if (!blob) {
            reject(new Error("Gagal mengonversi gambar."))
            return
          }
          const ext = IMAGE_EXTENSIONS[targetMimeType] || "bin"
          const fileName = getBaseFileName(file.name) + "." + ext
          resolve({
            blob,
            fileName,
            mimeType: targetMimeType,
          })
        },
        targetMimeType,
        quality
      )
    }

    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error("Gagal memuat file gambar."))
    }

    img.src = url
  })
}

function convertText(file: File, targetMimeType: string): Promise<FileConversionResult> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      const content = e.target?.result as string
      const ext = TEXT_EXTENSIONS[targetMimeType] || "txt"
      const fileName = getBaseFileName(file.name) + "." + ext
      const blob = new Blob([content], { type: targetMimeType })
      resolve({ blob, fileName, mimeType: targetMimeType })
    }
    reader.onerror = () => reject(new Error("Gagal membaca file teks."))
    reader.readAsText(file)
  })
}

function convertData(file: File, targetMimeType: string): Promise<FileConversionResult> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      const content = e.target?.result as string
      let result: string

      if (file.type === "text/csv" && targetMimeType === "application/json") {
        try {
          result = csvToJson(content)
        } catch {
          reject(new Error("Gagal mengonversi CSV ke JSON. Pastikan format CSV valid dengan header baris pertama."))
          return
        }
      } else if (file.type === "application/json" && targetMimeType === "text/csv") {
        try {
          result = jsonToCsv(content)
        } catch {
          reject(new Error("Gagal mengonversi JSON ke CSV. Pastikan file JSON berisi array objek."))
          return
        }
      } else {
        result = content
      }

      const ext = DATA_EXTENSIONS[targetMimeType] || "txt"
      const fileName = getBaseFileName(file.name) + "." + ext
      const blob = new Blob([result], { type: targetMimeType })
      resolve({ blob, fileName, mimeType: targetMimeType })
    }
    reader.onerror = () => reject(new Error("Gagal membaca file data."))
    reader.readAsText(file)
  })
}

function csvToJson(csv: string): string {
  // Handle both \n and \r\n line endings
  const lines = csv.replace(/\r\n/g, "\n").replace(/\r/g, "\n").trim().split("\n")
  if (lines.length === 0 || lines[0].trim() === "") return "[]"

  // Parse header row with support for quoted fields
  const headers = parseCSVLine(lines[0]).map((h) => h.trim())
  const rows = lines.slice(1).map((line) => {
    if (line.trim() === "") return null
    const values = parseCSVLine(line)
    const obj: Record<string, string> = {}
    headers.forEach((header, index) => {
      obj[header] = values[index] || ""
    })
    return obj
  }).filter(Boolean)

  return JSON.stringify(rows, null, 2)
}

function parseCSVLine(line: string): string[] {
  const fields: string[] = []
  let current = ""
  let inQuotes = false
  let i = 0

  while (i < line.length) {
    const char = line[i]

    if (inQuotes) {
      if (char === '"') {
        if (i + 1 < line.length && line[i + 1] === '"') {
          current += '"'
          i += 2
        } else {
          inQuotes = false
          i++
        }
      } else {
        current += char
        i++
      }
    } else {
      if (char === '"') {
        inQuotes = true
        i++
      } else if (char === ",") {
        fields.push(current)
        current = ""
        i++
      } else {
        current += char
        i++
      }
    }
  }
  fields.push(current)
  return fields
}

function jsonToCsv(json: string): string {
  const data = JSON.parse(json)
  if (!Array.isArray(data) || data.length === 0) return ""

  const headers = Object.keys(data[0])
  const csvRows = [
    headers.join(","),
    ...data.map((row) =>
      headers
        .map((h) => {
          const val = row[h]
          if (val === null || val === undefined) return ""
          const strVal = String(val)
          if (strVal.includes(",") || strVal.includes('"') || strVal.includes("\n")) {
            return '"' + strVal.replace(/"/g, '""') + '"'
          }
          return strVal
        })
        .join(",")
    ),
  ]

  return csvRows.join("\n")
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return bytes + " B"
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB"
  return (bytes / (1024 * 1024)).toFixed(2) + " MB"
}

export function getExtension(mimeType: string): string {
  const extMap: Record<string, string> = {
    "image/png": "png",
    "image/jpeg": "jpg",
    "image/webp": "webp",
    "text/plain": "txt",
    "text/markdown": "md",
    "text/csv": "csv",
    "application/json": "json",
  }
  return extMap[mimeType] || "bin"
}

export function revokeBlobUrl(url: string): void {
  URL.revokeObjectURL(url)
}
