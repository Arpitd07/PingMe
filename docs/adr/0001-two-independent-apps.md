# Two independent apps, no shared package

The server and the client are separate packages with their own lock files, and neither imports from
the other.

There is one server and one client, deployed to different places. A shared package would add a
workspace and build configuration to save one small file of types.

The cost: `client/src/types/api.ts` repeats the server's wire types and has to be kept in step by
hand. Revisit this if a second client appears.
