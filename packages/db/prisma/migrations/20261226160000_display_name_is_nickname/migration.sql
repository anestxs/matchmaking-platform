-- displayName holds the nickname with its original casing for every account.
UPDATE "User" SET "displayName" = "nickname" WHERE "displayName" IS NULL OR lower("displayName") <> "nickname";
