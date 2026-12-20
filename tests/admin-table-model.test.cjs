/* global require */

const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const { AdminDataTable } = require("../src/app/admin/cms-primitives.tsx");
const {
  getAdminTablePage,
  sortAdminTableRows,
} = require("../src/app/admin/admin-table-model.ts");

describe("admin table data helpers", () => {
  const rows = [
    { id: "c", title: "Record 10", order: 10 },
    { id: "a", title: "Record 2", order: 2 },
    { id: "b", title: "Record 1", order: 1 },
  ];
  const columns = [
    { key: "title", sortValue: (row) => row.title },
    { key: "order", sortValue: (row) => row.order },
  ];

  it("sorts text naturally and numeric values in either direction without mutating input", () => {
    assert.deepEqual(
      sortAdminTableRows(rows, columns, "title", false).map((row) => row.id),
      ["b", "a", "c"],
    );
    assert.deepEqual(
      sortAdminTableRows(rows, columns, "order", true).map((row) => row.id),
      ["c", "a", "b"],
    );
    assert.deepEqual(rows.map((row) => row.id), ["c", "a", "b"]);
  });

  it("clamps page bounds and returns an accurate slice for the current page", () => {
    assert.deepEqual(getAdminTablePage(rows, 2, 2), {
      pageCount: 2,
      currentPage: 2,
      start: 2,
      rows: [rows[2]],
    });
    assert.equal(getAdminTablePage(rows, 8, 2).currentPage, 2);
    assert.equal(getAdminTablePage(rows, 0, 0).currentPage, 1);
    assert.deepEqual(getAdminTablePage([], 1, 10).rows, []);
  });

  it("applies an initial sort to the table rows and heading", () => {
    const markup = renderToStaticMarkup(
      React.createElement(AdminDataTable, {
        ariaLabel: "Feedback submissions",
        columns: [
          { key: "created_at", label: "Date", sortValue: (row) => row.created_at, render: (row) => row.created_at },
        ],
        rows: [
          { id: "older", created_at: "2026-01-01" },
          { id: "newer", created_at: "2026-02-01" },
        ],
        emptyTitle: "No feedback",
        emptyDescription: "",
        initialSort: { key: "created_at", descending: true },
      }),
    );

    assert.match(markup, /aria-sort="descending"/);
    assert.ok(markup.indexOf("2026-02-01") < markup.indexOf("2026-01-01"));
  });
});
