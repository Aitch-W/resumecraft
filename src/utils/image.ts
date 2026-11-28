// 网关请求体上限 2,000,000 字符，压缩到 1.8M 以内留出 JSON 包装余量。
export async function compressImage(file: File): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image()
      image.onload = () => resolve(image)
      image.onerror = () => reject(new Error('图片读取失败，请换一张试试'))
      image.src = url
    })
    let side = 1600
    let quality = 0.82
    for (let attempt = 0; attempt < 6; attempt++) {
      const scale = Math.min(1, side / Math.max(img.width, img.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(img.width * scale))
      canvas.height = Math.max(1, Math.round(img.height * scale))
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('当前浏览器不支持图片处理')
      ctx.fillStyle = '#fff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      const data = canvas.toDataURL('image/jpeg', quality)
      if (data.length <= 1_800_000) return data
      side = Math.round(side * 0.8)
      quality = Math.max(0.5, quality - 0.1)
    }
    throw new Error('图片过大，请换一张更小的图片')
  } finally {
    URL.revokeObjectURL(url)
  }
}
