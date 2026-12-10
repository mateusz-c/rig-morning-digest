import type { DigestRow, NightDigest } from '../digest/types.js'

function displayOwner(owner: string | null) {
  return owner ?? '—'
}

function rowClass(row: DigestRow) {
  if (row.lastStatus === 'fail' || row.retries >= 3) return 'warn'
  return undefined
}

export function DigestPage({ night, digest }: { night: string; digest: NightDigest }) {
  return (
    <>
      <h1>digest · {night}</h1>
      {digest.badLines > 0 ? (
        <p class="mute">
          {digest.badLines} bad line{digest.badLines === 1 ? '' : 's'} skipped
        </p>
      ) : null}
      {digest.rows.length === 0 ? (
        <p class="mute">nothing ran</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>job</th>
              <th>owner</th>
              <th>runs</th>
              <th>retries</th>
              <th>last</th>
              <th>error</th>
              <th>first</th>
              <th>last at</th>
            </tr>
          </thead>
          <tbody>
            {digest.rows.map((row) => (
              <tr class={rowClass(row)}>
                <td>{row.job}</td>
                <td>{displayOwner(row.owner)}</td>
                <td>{row.runs}</td>
                <td>{row.retries}</td>
                <td>{row.lastStatus}</td>
                <td>{row.lastError ?? '—'}</td>
                <td>{row.firstAt}</td>
                <td>{row.lastAt}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  )
}