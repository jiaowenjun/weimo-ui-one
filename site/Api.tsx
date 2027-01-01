type Property<T> = T extends unknown ? Extract<keyof T, string> : never

// Tie the documented names to the component's public props, including union variants.
export function Api<Props>({
  name,
  types,
  rows,
}: {
  name: string
  types: string[]
  rows: [Property<Props>[], string][]
}) {
  return (
    <details id="api" className="surface install">
      <summary>
        API <code>{name}</code>
      </summary>
      <div className="instructions">
        <p className="api-types">
          导出类型{' '}
          {types.map((type) => (
            <code key={type}>{type}</code>
          ))}
        </p>
        <dl className="api-fields">
          {rows.map(([properties, text]) => (
            <div key={properties.join(' ')}>
              <dt>
                {properties.map((key) => (
                  <code key={key}>{key}</code>
                ))}
              </dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
      </div>
    </details>
  )
}
