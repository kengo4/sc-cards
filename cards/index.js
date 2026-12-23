// カードのファイルを増やしたら、ここに1行足す
import auth from './auth.js';
import crypto from './crypto.js';
import tls from './tls.js';
import mail from './mail.js';
import web from './web.js';
import net from './net.js';
import wifi from './wifi.js';
import malware from './malware.js';
import log from './log.js';
import mgmt from './mgmt.js';
import db from './db.js';
import dev from './dev.js';
export { GENRES } from './genres.js';
export const CARDS = [auth, crypto, tls, mail, web, net, wifi, malware, log, mgmt, db, dev].flat();
