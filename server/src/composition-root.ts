import { randomUUID } from 'node:crypto';

import { config } from './config/env.js';
import { messageRepository as messages } from './db/message-repository.js';
import { userRepository as users } from './db/user-repository.js';
import { createRealtime } from './realtime/socket-server.js';
import { createImageStore } from './services/image-store.js';
import { passwordHasher as passwords } from './services/passwords.js';
import { createTokenService } from './services/tokens.js';
import { authenticate } from './use-cases/authenticate.js';
import { deleteAccount } from './use-cases/delete-account.js';
import { listChats } from './use-cases/list-chats.js';
import { listMessages } from './use-cases/list-messages.js';
import { logIn } from './use-cases/log-in.js';
import { logOut } from './use-cases/log-out.js';
import { markSeen } from './use-cases/mark-seen.js';
import { purgeDeletedAccounts } from './use-cases/purge-deleted-accounts.js';
import { refreshSession } from './use-cases/refresh-session.js';
import { sendMessage } from './use-cases/send-message.js';
import { signUp } from './use-cases/sign-up.js';
import { updateProfile } from './use-cases/update-profile.js';

const tokens = createTokenService({
  accessSecret: config.accessTokenSecret,
  refreshSecret: config.refreshTokenSecret,
});
const images = createImageStore(config.cloudinary);
const realtime = createRealtime();
const now = () => new Date();
const session = { users, tokens, createSessionId: randomUUID };

const useCases = {
  signUp: signUp({ ...session, passwords }),
  logIn: logIn({ ...session, passwords }),
  logOut: logOut({ users, realtime: realtime.publisher }),
  authenticate: authenticate({ users, tokens }),
  refreshSession: refreshSession({ users, tokens }),
  updateProfile: updateProfile({ users, images }),
  deleteAccount: deleteAccount({ users, passwords, realtime: realtime.publisher, now }),
  purgeDeletedAccounts: purgeDeletedAccounts({
    users,
    messages,
    images,
    realtime: realtime.publisher,
    now,
  }),
  listChats: listChats({ users, messages }),
  listMessages: listMessages({ messages }),
  sendMessage: sendMessage({ users, messages, images, realtime: realtime.publisher }),
  markSeen: markSeen({ messages, realtime: realtime.publisher }),
  signUpload: images.signUpload,
};

export { realtime, useCases };
