import { Prose } from "@/components/prose"
import credits from "@/public/samples/credits.json"

export const metadata = { title: "Photo credits" }

export default function Credits() {
  return (
    <Prose title="Photo credits">
      <p>Destination photos come from Wikimedia Commons and are used under their licences. They have been resized.</p>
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
