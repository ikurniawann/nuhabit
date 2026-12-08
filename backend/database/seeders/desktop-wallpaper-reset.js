#!/usr/bin/env node
/**
 * Seeder: reset the NüHabit OS desktop wallpaper of every IAM account to the
 * default NUHABIT wallpaper.
 *
 * Usage:
 *   npm run db:seed:desktop-wallpaper
 */

const { spawnSync } = require("child_process");
const path = require("path");

const runner = path.join(__dirname, "run-sql-file.js");
const sql = path.join(__dirname, "desktop-wallpaper-reset.sql");

const result = spawnSync(process.execPath, [runner, sql], { stdio: "inherit" });
process.exit(result.status ?? 1);
