# PingMe server

Run instructions are in the root `README.md`; how the code is laid out is in `AGENTS.md` here.

## Endpoints

| Method and path                | Body or query                           |
| ------------------------------ | --------------------------------------- |
| `POST /auth/signup`            | `fullName`, `email`, `password`, `bio?` |
| `POST /auth/login`             | `email`, `password`                     |
| `POST /auth/refresh`           | `refreshToken`                          |
| `POST /auth/logout`            |                                         |
| `GET /users/me`                |                                         |
| `PATCH /users/me`              | `fullName?`, `bio?`, `avatarUrl?`       |
| `DELETE /users/me`             | `password`                              |
| `POST /uploads/signature`      |                                         |
| `GET /chats`                   |                                         |
| `GET /chats/:userId/messages`  | `before?`, `limit?`                     |
| `POST /chats/:userId/messages` | `text?`, `imageUrl?`, `clientId?`       |
| `POST /chats/:userId/seen`     | `upToId`                                |

Signed-in routes need `Authorization: Bearer <accessToken>`. Sockets pass the same token as
`auth.token`.
