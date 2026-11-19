import { Prose } from "@/components/prose"
import list from "@/public/samples/credits.json"

type Credit = { file: string; alt: string; author: string; source: string; license: string; licenseUrl: string }
const credits = list as Credit[]

export const metadata = { title: "Photo credits" }

export default function Credits() {
  return (
    <Prose title="Photo credits">
      <p>Destination photos come from Wikimedia Commons and are used under their licences. They have been resized and are served from our image host.</p>
      <ul style={{ display: "grid", gap: 8 }}>
        {credits.map((photo) => (
          <li key={photo.file}>
            <a href={photo.source} target="_blank" rel="noreferrer">{photo.alt}</a> by {photo.author},{" "}
            {photo.licenseUrl ? <a href={photo.licenseUrl} target="_blank" rel="noreferrer">{photo.license}</a> : photo.license}
          </li>
        ))}
      </ul>
    </Prose>
  )
}
