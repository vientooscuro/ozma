# Realtime user views

Open user views, including nested and modal ones, are updated automatically. To keep the data until a manual reload, set a view attribute:

```sql
select
    @type = 'table',
    @realtime = false,
    id,
    name
from base.people
```

The attribute applies only to this view, nested views have their own. New arguments, a manual reload, a save and a new schema version can still reload the data. When the definition of a user view changes, OzmaDB changes the schema version, and all open views load their definitions and data again.

A browser tab uses one WebSocket. On the first load the UI requests `realtimeRows: true` and keeps the original rows and the snapshot id. After a write OzmaDB checks the current permissions and sends changed and added rows, moves, the new number of rows and attributes. An ordinary update does not need another request to `entries`.

The UI coalesces subscription changes within a microtask and deduplicates cursors and topics. Each subscription fits within 256 cursors, 1,800 topics and 72 KiB. If another view would exceed any limit, the UI shows a warning and refreshes that view over HTTP every 15–20 seconds while visible and idle. Closing other views automatically frees capacity and switches eligible views back to WebSocket updates.

For views with an unambiguous key OzmaDB can skip changes of unused fields or recalculate only the affected rows. If the contents or the order of a page change, the server first requests its keys with the original filters and sorting. When sort values are equal, the id or the group key is the last criterion on such pages. Add this key to `order by` to get the same order from an ordinary HTTP request.

Complex queries, for example with window functions or `distinct`, are recalculated completely. Only the difference is sent.

If the server has lost the snapshot, the view definition has changed, or a patch can't be applied, the UI loads the view over HTTP. Servers that only send notifications keep working. Changed values in tables and forms are highlighted, unless the system asks for reduced motion. Updates wait while the user is editing, has unsaved changes, or the tab is hidden. This is not a write conflict check.

The feature needs OzmaDB with realtime support; without it views load as before. A proxy has to pass WebSocket upgrades on `/api/views/realtime`. Route all connections for one database to the same OzmaDB process. Direct SQL writes and commits on other processes produce no immediate notifications. Servers with periodic reconciliation request an HTTP refresh every five minutes by default (OzmaDB:Realtime:ReconcileSeconds).

To test the client, start the UI without authorization and run `E2E_URL=http://localhost:5173 E2E_REALTIME=1 yarn e2e realtime.spec.js`. The test replaces the responses and the WebSocket and does not write to the database.
