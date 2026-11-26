import dns from 'node:dns';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { applySrvDnsServers, maskMongoUri } from '../src/config/db';

afterEach(() => vi.restoreAllMocks());

describe('maskMongoUri', () => {
  it('hides username and password', () => {
    expect(
      maskMongoUri(
        'mongodb+srv://alice:s3cr%40t@cluster0.ab12c.mongodb.net/taskflow?retryWrites=true',
      ),
    ).toBe('mongodb+srv://***:***@cluster0.ab12c.mongodb.net/taskflow?retryWrites=true');
    expect(maskMongoUri('mongodb://bob:pw@db1:27017,db2:27017/app')).toBe(
      'mongodb://***:***@db1:27017,db2:27017/app',
    );
    expect(maskMongoUri('mongodb://onlyuser@localhost/app')).toBe(
      'mongodb://***:***@localhost/app',
    );
  });

  it('leaves URIs without credentials untouched', () => {
    expect(maskMongoUri('mongodb://127.0.0.1:27017/taskflow')).toBe(
      'mongodb://127.0.0.1:27017/taskflow',
    );
  });

  it('masks URIs embedded in error messages', () => {
    expect(maskMongoUri('failed to connect to mongodb+srv://u:p@c.net/x: timeout')).toBe(
      'failed to connect to mongodb+srv://***:***@c.net/x: timeout',
    );
  });
});

describe('applySrvDnsServers', () => {
  it('sets DNS servers for mongodb+srv URIs', () => {
    const spy = vi.spyOn(dns, 'setServers').mockImplementation(() => {});
    const servers = applySrvDnsServers(
      'mongodb+srv://u:p@cluster0.x.mongodb.net/db',
      ' 8.8.8.8 , 1.1.1.1 ',
    );
    expect(servers).toEqual(['8.8.8.8', '1.1.1.1']);
    expect(spy).toHaveBeenCalledWith(['8.8.8.8', '1.1.1.1']);
  });

  it('does nothing for standard mongodb URIs or an empty list', () => {
    const spy = vi.spyOn(dns, 'setServers').mockImplementation(() => {});
    expect(applySrvDnsServers('mongodb://127.0.0.1:27017/db', '8.8.8.8')).toBeNull();
    expect(applySrvDnsServers('mongodb+srv://c.net/db', ' , ')).toBeNull();
    expect(spy).not.toHaveBeenCalled();
  });

  it('reports invalid server addresses clearly', () => {
    expect(() => applySrvDnsServers('mongodb+srv://c.net/db', 'not-an-ip')).toThrow(
      /Invalid DNS_SERVERS "not-an-ip"/,
    );
  });
});
