import test from 'node:test';
import assert from 'node:assert/strict';
import {createPostgresRepository} from '../apps/api/postgres-repository.mjs';

const alice = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const bob = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const workspace = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

function fixture({failRollback = false} = {}) {
  const connections = [];
  const pool = {
    async connect() {
      const calls = [];
      const releases = [];
      const connection = {
        calls, releases,
        async query(sql, values) {
          calls.push({sql, values});
          if (sql === 'ROLLBACK' && failRollback) throw new Error('network failure');
          return {rows: []};
        },
        release(discard) { releases.push(discard); }
      };
      connections.push(connection);
      return connection;
    }
  };
  return {repository: createPostgresRepository(pool), connections};
}

test('repository rejects access outside a transaction', async () => {
  const {repository, connections} = fixture();
  await assert.rejects(repository.listWorkspaces(alice), /TRANSACTION_REQUIRED/);
  await assert.rejects(repository.transaction('invalid', async () => {}), /INVALID_IDENTITY/);
  assert.equal(connections.length, 0);
});

test('successful request sets local identity and commits before releasing', async () => {
  const {repository, connections} = fixture();
  const result = await repository.transaction(alice, () => repository.listWorkspaces(alice));
  assert.deepEqual(result, []);
  const [connection] = connections;
  assert.equal(connection.calls[0].sql, 'BEGIN');
  assert.deepEqual(connection.calls[1], {
    sql: "SELECT set_config('app.user_id', $1, true)", values: [alice]
  });
  assert.deepEqual(connection.calls[2].values, [alice]);
  assert.equal(connection.calls[3].sql, 'COMMIT');
  assert.deepEqual(connection.releases, [undefined]);
});

test('concurrent identities never share a connection or actor', async () => {
  const {repository, connections} = fixture();
  let unblock;
  const gate = new Promise(resolve => { unblock = resolve; });
  let entered;
  const ready = new Promise(resolve => { entered = resolve; });
  const first = repository.transaction(alice, async () => {
    entered();
    await gate;
    return repository.membershipsFor(alice, workspace);
  });
  await ready;
  try {
    await repository.transaction(bob, async () => {
      await assert.rejects(repository.membershipsFor(alice, workspace), /IDENTITY_MISMATCH/);
      return repository.membershipsFor(bob, workspace);
    });
  } finally {
    unblock();
    await first;
  }
  assert.equal(connections.length, 2);
  for (const [index, identity] of [alice, bob].entries()) {
    assert.deepEqual(connections[index].calls[1].values, [identity]);
    assert.deepEqual(connections[index].calls[2].values, [identity, workspace]);
    assert.equal(connections[index].calls[3].sql, 'COMMIT');
  }
});

test('nested transaction is rejected without borrowing another connection', async () => {
  const {repository, connections} = fixture();
  await repository.transaction(alice, async () => {
    await assert.rejects(repository.transaction(bob, async () => {}), /NESTED_TRANSACTION/);
  });
  assert.equal(connections.length, 1);
});

test('failed operation rolls back and preserves original error', async () => {
  const {repository, connections} = fixture();
  const failure = new Error('operation failed');
  await assert.rejects(repository.transaction(alice, async () => { throw failure; }),
    error => error === failure);
  assert.equal(connections[0].calls.at(-1).sql, 'ROLLBACK');
  assert.deepEqual(connections[0].releases, [undefined]);
});

test('failed rollback discards connection exactly once', async () => {
  const {repository, connections} = fixture({failRollback: true});
  await assert.rejects(repository.transaction(alice, async () => {
    throw new Error('original failure');
  }), /original failure/);
  assert.deepEqual(connections[0].releases, [true]);
});

test('detached asynchronous work cannot reuse a completed transaction', async () => {
  const {repository, connections} = fixture();
  let resume;
  const gate = new Promise(resolve => { resume = resolve; });
  let detached;
  await repository.transaction(alice, async () => {
    detached = gate.then(() => repository.listWorkspaces(alice));
  });
  resume();
  await assert.rejects(detached, /TRANSACTION_REQUIRED/);
  assert.equal(connections[0].calls.at(-1).sql, 'COMMIT');
});
