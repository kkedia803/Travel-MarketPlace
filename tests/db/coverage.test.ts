import { execFileSync } from "node:child_process"
import { describe, expect, it } from "vitest"
import { stack } from "./helpers"

const query = (sql: string) =>
  execFileSync("docker", ["exec", "supabase_db_tracoit", "psql", "-U", "postgres", "-tAc", sql], { encoding: "utf8" }).trim()

describe("every object in the public schema", () => {
  it("has row level security on every table", () => {
    expect(stack.url).toBeTruthy()
    expect(query("select tablename from pg_tables where schemaname='public' and not rowsecurity")).toBe("")
  })

  it("lets signed out visitors write nowhere", () => {
    expect(query(`select table_name || ':' || privilege_type from information_schema.role_table_grants
      where table_schema='public' and grantee='anon' and privilege_type <> 'SELECT'`)).toBe("")
  })

  it("pins the search path of every privileged function", () => {
    expect(query(`select proname from pg_proc where pronamespace='public'::regnamespace and prosecdef
      and not coalesce(array_to_string(proconfig,','),'') like '%search_path=%'`)).toBe("")
  })
})
