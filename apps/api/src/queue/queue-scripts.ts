const REMOVE_TICKET = `
local function removeTicket(id, ticket)
  redis.call('DEL', 'mm:ticket:' .. id, 'mm:ticket-ready:' .. id)
  redis.call('ZREM', 'mm:queue:' .. ticket.mode, id)
  for _, userId in ipairs(ticket.userIds) do
    if redis.call('GET', 'mm:player:' .. userId) == id then
      redis.call('DEL', 'mm:player:' .. userId)
    end
  end
  if ticket.partyId and redis.call('GET', 'mm:party:' .. ticket.partyId) == id then
    redis.call('DEL', 'mm:party:' .. ticket.partyId)
  end
end
`;

export const ENQUEUE_SCRIPT = `
local ticket = cjson.decode(ARGV[1])
for _, userId in ipairs(ticket.userIds) do
  if redis.call('EXISTS', 'mm:player:' .. userId) == 1 then return 0 end
end
if ticket.partyId and redis.call('EXISTS', 'mm:party:' .. ticket.partyId) == 1 then
  return 0
end
redis.call('SET', 'mm:ticket:' .. ticket.id, ARGV[1])
for _, userId in ipairs(ticket.userIds) do
  redis.call('SET', 'mm:player:' .. userId, ticket.id)
end
if ticket.partyId then
  redis.call('SET', 'mm:party:' .. ticket.partyId, ticket.id)
end
redis.call('ZADD', 'mm:queue:' .. ticket.mode, ticket.enqueuedAt, ticket.id)
return 1
`;

export const CANCEL_SCRIPT = `${REMOVE_TICKET}
local raw = redis.call('GET', 'mm:ticket:' .. ARGV[1])
if not raw then return false end
removeTicket(ARGV[1], cjson.decode(raw))
return raw
`;

export const CLAIM_SCRIPT = `
local check = cjson.decode(ARGV[1])
for _, id in ipairs(check.ticketIds) do
  if not redis.call('ZSCORE', 'mm:queue:' .. check.mode, id) then return 0 end
end
for _, id in ipairs(check.ticketIds) do
  redis.call('ZREM', 'mm:queue:' .. check.mode, id)
  redis.call('SET', 'mm:ticket-ready:' .. id, check.id)
end
redis.call('SET', 'mm:ready:' .. check.id, ARGV[1], 'PX', ARGV[2])
redis.call('ZADD', 'mm:ready-checks', check.deadline, check.id)
return 1
`;

export const ACCEPT_SCRIPT = `
local raw = redis.call('GET', 'mm:ready:' .. ARGV[1])
if not raw then return -1 end
local check = cjson.decode(raw)
local member = false
for _, userId in ipairs(check.userIds) do
  if userId == ARGV[2] then member = true end
end
if not member then return -1 end
local accepted = 'mm:ready:' .. ARGV[1] .. ':accepted'
redis.call('SADD', accepted, ARGV[2])
redis.call('PEXPIRE', accepted, ARGV[3])
return redis.call('SCARD', accepted)
`;

export const FINALIZE_SCRIPT = `
local raw = redis.call('GET', 'mm:ready:' .. ARGV[1])
if not raw then return false end
local check = cjson.decode(raw)
local accepted = 'mm:ready:' .. ARGV[1] .. ':accepted'
if redis.call('SCARD', accepted) < #check.userIds then return false end
redis.call('DEL', 'mm:ready:' .. ARGV[1], accepted)
redis.call('ZREM', 'mm:ready-checks', ARGV[1])
return raw
`;

export const FAIL_SCRIPT = `${REMOVE_TICKET}
local raw = redis.call('GET', 'mm:ready:' .. ARGV[1])
if not raw then return false end
local check = cjson.decode(raw)
local accepted = 'mm:ready:' .. ARGV[1] .. ':accepted'
local culprit = ARGV[2]
local requeued, removed = {}, {}
for _, id in ipairs(check.ticketIds) do
  local ticketRaw = redis.call('GET', 'mm:ticket:' .. id)
  if ticketRaw then
    local ticket = cjson.decode(ticketRaw)
    local keep = true
    if culprit ~= '' then
      keep = id ~= culprit
    else
      for _, userId in ipairs(ticket.userIds) do
        if redis.call('SISMEMBER', accepted, userId) == 0 then
          keep = false
        end
      end
    end
    if keep then
      redis.call('DEL', 'mm:ticket-ready:' .. id)
      redis.call('ZADD', 'mm:queue:' .. ticket.mode, ticket.enqueuedAt, id)
      table.insert(requeued, ticketRaw)
    else
      removeTicket(id, ticket)
      table.insert(removed, ticketRaw)
    end
  end
end
redis.call('DEL', 'mm:ready:' .. ARGV[1], accepted)
redis.call('ZREM', 'mm:ready-checks', ARGV[1])
return { requeued, removed }
`;

export const REQUEUE_SCRIPT = `
local raw = redis.call('GET', 'mm:ticket:' .. ARGV[1])
if not raw then return 0 end
local ticket = cjson.decode(raw)
redis.call('DEL', 'mm:ticket-ready:' .. ARGV[1])
redis.call('ZADD', 'mm:queue:' .. ticket.mode, ticket.enqueuedAt, ARGV[1])
return 1
`;

export const RELEASE_LOCK_SCRIPT = `
if redis.call('GET', KEYS[1]) == ARGV[1] then
  return redis.call('DEL', KEYS[1])
end
return 0
`;
