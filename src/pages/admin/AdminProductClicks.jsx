import { supabase } from '../../lib/supabase'
import { Loaded, Table, useQuery } from './ui'

const loadClicks = () => supabase
  .from('affiliate_clicks').select('product_name, supplier, clicked_at').order('clicked_at', { ascending: false })

export default function AdminProductClicks() {
  const state = useQuery(loadClicks)
  return (
    <Loaded state={state} empty="No manufacturer links have been opened yet.">
      {clicks => {
        const products = new Map()
        for (const c of clicks) {
          const key = `${c.supplier} ${c.product_name}`
          const row = products.get(key) || { count: 0, last: c.clicked_at }
          products.set(key, { ...row, count: row.count + 1 })
        }
        const rows = [...products].sort((a, b) => b[1].count - a[1].count)
          .map(([key, p]) => ({ key, cells: [key, p.count, new Date(p.last).toLocaleString()] }))
        return <Table head={['Product', 'Clicks', 'Last click']} rows={rows} />
      }}
    </Loaded>
  )
}
