# PingMe

A one-to-one chat app. This glossary is the canonical language for the codebase.

**User**:
A person with a PingMe login.
_Avoid_: member, friend

**Account**:
The stored form of a User, including the password hash and live sessions. It never leaves the server.

**Profile**:
What other Users may see: name, bio and photo. It does not include the email address.

**Contact**:
Another User you can message. Today that is every other User.

**Chat**:
A Contact as it appears in your list, with the last Message and the unread count.

**Conversation**:
All the Messages between two Users.
_Avoid_: thread, room

**Message**:
Text, an image or both, from one User to another.

**Client id**:
An id the sender creates for a Message, so that retrying a send stores it once.

**Seen**:
The receiver has had the Message on screen. Marked up to a given Message, never "everything".
_Avoid_: read

**Session**:
One login on one device. Logging out ends that Session only.

**Deleted account**:
An Account closed by its User. Sign-in details, profile and Sessions are erased at once and it
cannot be undone. Its Conversations stay readable for a day, with nothing more sent either way.

**Purge**:
Erasing a Deleted account for good a day later, with every Message its User sent or received and
the images they uploaded.

**Presence**:
Whether a User has at least one live connection.
