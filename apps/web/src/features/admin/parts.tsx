import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent, type ReactNode } from 'react'
import { errorText } from '../../api/client'

const PAGE_SIZE = 20

/** A table that can scroll sideways on a small screen without moving the page. */
export function Table({ columns, children }: { columns: string[]; children: ReactNode }) {
  return (
    <div className="table" tabIndex={0} role="region" aria-label="Table">
      <table>
        <thead>
          <tr>
            {columns.map((name) => (
              <th key={name} scope="col">
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  )
}

export function Search({ label, onSearch }: { label: string; onSearch: (text: string) => void }) {
  const [text, setText] = useState('')
  function submit(event: FormEvent) {
    event.preventDefault()
    onSearch(text.trim())
  }
  return (
    <form className="admin__search" role="search" onSubmit={submit}>
      <input aria-label={label} placeholder={label} value={text} onChange={(event) => setText(event.target.value)} />
      <button type="submit" className="button button--quiet">
        Search
      </button>
    </form>
  )
}

export function Pages({ page, total, onChange }: { page: number; total: number; onChange: (page: number) => void }) {
  const last = Math.max(1, Math.ceil(total / PAGE_SIZE))
  if (last === 1) return null
  return (
    <div className="admin__pages">
      <button type="button" className="button button--quiet" disabled={page === 1} onClick={() => onChange(page - 1)}>
        Previous
      </button>
      <span>
        Page {page} of {last}
      </span>
      <button type="button" className="button button--quiet" disabled={page === last} onClick={() => onChange(page + 1)}>
        Next
      </button>
    </div>
  )
}

export function Problem({ error }: { error: unknown }) {
  return error ? (
    <p className="problem" role="alert">
      {errorText(error)}
    </p>
  ) : null
}

// eslint-disable-next-line react-refresh/only-export-components
export const pageParams = (page: number) => ({ skip: (page - 1) * PAGE_SIZE, limit: PAGE_SIZE })

/** Runs one admin action, then loads the named lists again. */
// eslint-disable-next-line react-refresh/only-export-components
export function useAction<T>(action: (value: T) => Promise<unknown>, reload: string[], after?: () => void) {
  const queries = useQueryClient()
  return useMutation({
    mutationFn: action,
    onSuccess: async () => {
      await Promise.all(reload.map((name) => queries.invalidateQueries({ queryKey: [name] })))
      after?.()
    },
  })
}
