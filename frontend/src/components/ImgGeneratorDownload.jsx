import '../styles/ImageDownload.css'

async function downloadImageAsPng(imageUrl, fileName) {
  if (!imageUrl) return

  try {
    const response = await fetch(imageUrl)
    if (!response.ok) throw new Error(`Image request failed: ${response.status}`)

    const sourceUrl = URL.createObjectURL(await response.blob())
    const image = new Image()
    image.src = sourceUrl
    await image.decode()

    const canvas = document.createElement('canvas')
    canvas.width = image.naturalWidth
    canvas.height = image.naturalHeight
    canvas.getContext('2d').drawImage(image, 0, 0)
    const pngBlob = await new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob)
        else reject(new Error('PNG conversion failed'))
      }, 'image/png')
    })
    URL.revokeObjectURL(sourceUrl)

    const downloadUrl = URL.createObjectURL(pngBlob)
    const link = document.createElement('a')
    link.href = downloadUrl
    link.download = fileName
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(downloadUrl)
  } catch {
    // Fall back to the browser's native handling when a remote image blocks CORS.
    const link = document.createElement('a')
    link.href = imageUrl
    link.download = fileName
    link.target = '_blank'
    link.rel = 'noreferrer'
    document.body.appendChild(link)
    link.click()
    link.remove()
  }
}

function ImageWithDownload({ imageUrl, fileName, imageClassName = 'img-gen-cover', alt = '' }) {
  return (
    <div className='cover-img-wrap'>
      <img className={imageClassName} src={imageUrl || undefined} alt={alt} />
      {imageUrl && (
        <button
          type='button'
          className='cover-img-download'
          aria-label='PNG download'
          title='PNG download'
          onClick={() => downloadImageAsPng(imageUrl, fileName)}
        >
          <svg viewBox='0 0 24 24' aria-hidden='true' focusable='false'>
            <path d='M12 3v11m0 0 4-4m-4 4-4-4M5 17v2h14v-2' />
          </svg>
        </button>
      )}
    </div>
  )
}

export { downloadImageAsPng }
export default ImageWithDownload
