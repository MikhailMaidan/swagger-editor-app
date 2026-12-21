# Database Designer

Open **Design → Database Designer** in the workspace. Choose **Read editor**
to take a snapshot of your API, **Start blank** to design by hand, or
**Try library example** to explore a small publishing database. This tool
runs in your tab. It never edits the API, connects to a database, or executes SQL.

## Try a migration

1. Load the library example and open **Diagram**. Select `book` to see its
   publisher and the ordered `book_authors` relationship. Use **Show related
   tables only** to isolate a neighborhood. The SVG download preserves the
   current filter and includes the full diagram height, regardless of zoom.
2. In **Schema SQL**, choose SQLite or PostgreSQL and download the initial
   creation script. Review it before using it on an empty database.
3. In **Migration**, choose **Pin current design**. Return to **Tables**,
   select `book`, add a column, and name it `isbn`. Leave it nullable and
   set its index to **Unique**.
4. Return to **Migration**. The SQL now adds the column and creates its
   index. Turn on **Not null** for the new column and check again. The
   designer flags the need to fill existing rows and withholds the script.
   Undo the edit to get the additive migration back.

You can also load an earlier design with **Use saved project as baseline**.
This uses that file's current design, keeping the active draft and dialect.
Comparisons use physical SQL names. Renames appear as removal and addition.
A change to a key, type, nullability, foreign key, existing index or uniqueness
requires manual review, as does removing a table or column. The planner
generates no partial script if any such change is present. It assumes the
database already matches the baseline in the selected dialect.

## Mapping decisions

- The importer reads OpenAPI `components.schemas` or Swagger 2
  `definitions`. It also reads inline objects and arrays of objects from
  request bodies and successful responses, using the first JSON representation
  for OpenAPI. An inline shape becomes its own table. Exclude duplicates or
  transport-only models with the table checkboxes.
- Local references and object fields in `allOf` are supported. For a repeated
  property, the last definition wins and an import note flags it. External
  files are never fetched. Review import notes for unresolved references,
  skipped models and fields stored as JSON.
- Required, non-nullable integer, UUID or text properties named `id` become
  primary keys. Otherwise the designer adds an integer key, avoiding collisions
  with existing columns. You can choose another primary key and rename tables
  and fields. References follow the target's key name and type.
- A direct reference to an object becomes an indexed foreign key. A list of
  references becomes a join table keyed by owner and position. Positions
  preserve order and allow repeated items. Removing the owner removes its
  links. The target cannot be deleted while referenced. A join table does
  not distinguish null, missing and empty lists. Choose JSON to keep the
  original nested representation.
- PostgreSQL uses native UUID, date, timestamp with time zone and JSONB types.
  SQLite stores these as text, checks JSON validity and constrains booleans
  to 0 and 1. Enable foreign keys on each SQLite connection. SQL generation
  does not translate every API constraint, default, example or validation rule.

## Saving work

**Save project** downloads the mapping, original names, import notes, dialect
and optional baseline as versioned JSON. **Open project** restores them.
Reading a new source rebuilds the mapping and retains the pinned baseline.
Undo and redo keep up to 20 edits in memory only. Save before leaving the page.

Source documents and project files are limited to 2 MiB each. A design allows
80 models, 100 fields per model and 1,200 fields total, with additional bounds
on reference expansion. SQL identifiers are at most 48 characters. The
designer normalizes names and resolves collisions during import. During edits,
invalid names and references block SQL export until corrected.
