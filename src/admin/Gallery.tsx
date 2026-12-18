import { Card, PageTitle } from './ui'
import PhotoManager from './PhotoManager'

export default function Gallery() {
  return <>
    <PageTitle title="Galeri Website"/>
    <Card>
      <p className="text-sm text-muted">Foto di sini tampil di bagian <b>Galeri</b> website. Foto unit yang dicentang “Tampil di galeri” (di menu Armada) juga ikut tampil. Foto pertama jadi foto utama galeri.</p>
      <PhotoManager unitId={null} kind="general" title="Foto galeri umum" showGalleryToggle/>
    </Card>
  </>
}
