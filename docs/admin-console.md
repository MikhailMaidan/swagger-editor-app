# Admin Console Builder

Turns the OpenAPI or Swagger document into a small back office for people who do
not write HTTP requests. Open **Export → Admin Console Builder**, read the
document, choose the resources and download the console.

## What is generated

- A **resource** for each list-and-item pair, such as `/users` and
  `/users/{id}`: a table (`GET` list), a detail view (`GET` item), a **New** form
  (`POST`), an edit form (`PATCH`, otherwise `PUT`) and a **Delete** button.
- An **action** form for every other operation.
- Inputs that follow the schemas: choices for enums and booleans, one field per
  body property, JSON boxes for nested values. Input is validated before it is
  sent. `PATCH` sends only the fields that changed.

The console is **read only by default**. Clear the option to include creating,
editing and deleting. Deleting and other destructive actions ask first.

## Running it

- **HTML file** – open it in a browser. The API must allow the page with CORS.
- **Local proxy** – `node admin-console.mjs`, then open the printed address.
  Requires Node 20 or newer. It listens on `127.0.0.1` only, serves the page and
  forwards `/api/…` to the API. `CONSOLE_UPSTREAM` changes the API and
  `CONSOLE_PORT` the port (8788).

## Safety

- Credentials are typed into the page, kept in memory and never stored.
- API data is written as text, never as HTML.
- Redirects are not followed, so credentials do not move to another host.
- The proxy rejects requests from other sites and from unexpected host names.
- The console only hides operations. The API must still enforce permissions.

## Limits

- Operations with request bodies the converter cannot express (for example file
  uploads) are left out and listed.
- Cookie authentication does not work, because browsers do not let a page set
  cookies.
- A table shows the first 200 records and 8 columns. Paging uses the list
  operation's own parameters.
- Integers too long for JavaScript are kept as text, so they are not rounded;
  in a request body they are sent as strings.
