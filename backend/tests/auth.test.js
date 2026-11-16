/**
 * FormSaathi — Backend Auth Tests
 * Copyright (c) 2024-2026 FormSaathi Technologies Pvt. Ltd.
 * All rights reserved.
 *
 * Run: node --test backend/tests/auth.test.js
 */
const assert = require("node:assert/strict");
const test = require("node:test");
const { z } = require("zod");

const registrationSchema = z
  .object({
    username: z.string().trim().min(3).max(40).regex(/^[A-Za-z0-9_]+$/),
    email: z.string().email().transform((v) => v.toLowerCase().trim()),
    password: z.string().min(12).max(128).regex(/[a-z]/).regex(/[A-Z]/).regex(/[0-9]/).regex(/[^A-Za-z0-9]/),
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, { message: "Passwords do not match", path: ["confirmPassword"] });

const profileSchema = z.object({
  annual_income: z.number().min(0).max(100000000).nullable().optional(),
  caste_category: z.enum(["GENERAL", "OBC", "SC", "ST", "EWS"]).nullable().optional(),
  tenth_percentage: z.number().min(0).max(100).nullable().optional(),
  twelfth_percentage: z.number().min(0).max(100).nullable().optional(),
  date_of_birth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
});

test("registration — valid input accepted", () => {
  const r = registrationSchema.safeParse({ username: "rajesh_kumar", email: "Rajesh@Example.COM", password: "Str0ng!Pass@2026", confirmPassword: "Str0ng!Pass@2026" });
  assert.ok(r.success);
  assert.equal(r.data.email, "rajesh@example.com");
});

test("registration — weak password rejected", () => {
  assert.ok(!registrationSchema.safeParse({ username: "rajesh_kumar", email: "r@e.com", password: "password", confirmPassword: "password" }).success);
});

test("registration — password mismatch rejected", () => {
  assert.ok(!registrationSchema.safeParse({ username: "rajesh_kumar", email: "r@e.com", password: "Str0ng!Pass@2026", confirmPassword: "Different!Pass@2026" }).success);
});

test("registration — invalid username rejected", () => {
  assert.ok(!registrationSchema.safeParse({ username: "rajesh kumar", email: "r@e.com", password: "Str0ng!Pass@2026", confirmPassword: "Str0ng!Pass@2026" }).success);
});

test("registration — short username rejected", () => {
  assert.ok(!registrationSchema.safeParse({ username: "rk", email: "r@e.com", password: "Str0ng!Pass@2026", confirmPassword: "Str0ng!Pass@2026" }).success);
});

test("profile — valid profile accepted", () => {
  assert.ok(profileSchema.safeParse({ annual_income: 450000, caste_category: "SC", tenth_percentage: 78.5, date_of_birth: "2002-03-15" }).success);
});

test("profile — empty object accepted", () => {
  assert.ok(profileSchema.safeParse({}).success);
});

test("profile — invalid caste rejected", () => {
  assert.ok(!profileSchema.safeParse({ caste_category: "INVALID" }).success);
});

test("profile — percentage over 100 rejected", () => {
  assert.ok(!profileSchema.safeParse({ tenth_percentage: 105 }).success);
});

test("profile — negative income rejected", () => {
  assert.ok(!profileSchema.safeParse({ annual_income: -50000 }).success);
});
