import dotenv from "dotenv";
import { PrismaClient } from "@prisma/client";
import { encryptText } from "../lib/crypto";
import { hashPassword } from "../lib/password";

dotenv.config({ path: ".env.local" });
dotenv.config();

const prisma = new PrismaClient();

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const now = Date.now();
const ago = (ms: number) => new Date(now - ms);

async function main() {
  console.log("Clearing existing demo data…");

  await prisma.callParticipant.deleteMany();
  await prisma.callLog.deleteMany();
  await prisma.message.deleteMany();
  await prisma.conversationMember.deleteMany();
  await prisma.conversation.deleteMany();
  await prisma.friendship.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await hashPassword("demo1234");

  const [aria, noah, maya, leo, sofia, jules] = await Promise.all([
    prisma.user.create({
      data: {
        name: "Aria Bennett",
        username: "aria",
        passwordHash,
        bio: "Photographer chasing golden hour. Prints, coffee, and long walks with a camera.",
        status: "online",
        lastSeenAt: ago(2 * MINUTE),
        createdAt: ago(240 * DAY),
      },
    }),
    prisma.user.create({
      data: {
        name: "Noah Rivera",
        username: "noah",
        passwordHash,
        bio: "Zine editor. Collector of film grain and good conversation.",
        status: "online",
        lastSeenAt: ago(4 * MINUTE),
        createdAt: ago(220 * DAY),
      },
    }),
    prisma.user.create({
      data: {
        name: "Maya Chen",
        username: "maya",
        passwordHash,
        bio: "Product designer. I make interfaces and playlists, usually at the same time.",
        status: "away",
        lastSeenAt: ago(35 * MINUTE),
        createdAt: ago(200 * DAY),
      },
    }),
    prisma.user.create({
      data: {
        name: "Leo Martins",
        username: "leo",
        passwordHash,
        bio: "Analog cameras, weekend markets, and the occasional road trip.",
        status: "offline",
        lastSeenAt: ago(23 * HOUR),
        createdAt: ago(180 * DAY),
      },
    }),
    prisma.user.create({
      data: {
        name: "Sofia Almeida",
        username: "sofia",
        passwordHash,
        bio: "Illustrator. Currently drawing tiny buildings and big skies.",
        status: "online",
        lastSeenAt: ago(12 * HOUR),
        createdAt: ago(120 * DAY),
      },
    }),
    prisma.user.create({
      data: {
        name: "Jules Park",
        username: "jules",
        passwordHash,
        bio: "Sound designer. If it hums, I probably recorded it.",
        status: "offline",
        lastSeenAt: ago(2 * DAY),
        createdAt: ago(90 * DAY),
      },
    }),
  ]);

  console.log("Creating friendships…");

  await prisma.friendship.createMany({
    data: [
      {
        requesterId: aria.id,
        addresseeId: noah.id,
        status: "accepted",
        createdAt: ago(150 * DAY),
      },
      {
        requesterId: maya.id,
        addresseeId: aria.id,
        status: "accepted",
        createdAt: ago(120 * DAY),
      },
      {
        requesterId: aria.id,
        addresseeId: leo.id,
        status: "accepted",
        createdAt: ago(80 * DAY),
      },
      {
        requesterId: noah.id,
        addresseeId: maya.id,
        status: "accepted",
        createdAt: ago(75 * DAY),
      },
      {
        requesterId: sofia.id,
        addresseeId: aria.id,
        status: "pending",
        createdAt: ago(3 * HOUR),
      },
      {
        requesterId: aria.id,
        addresseeId: jules.id,
        status: "pending",
        createdAt: ago(2 * DAY),
      },
    ],
  });

  console.log("Creating conversations…");

  const noahConversation = await prisma.conversation.create({
    data: {
      createdAt: ago(60 * DAY),
      updatedAt: ago(6 * MINUTE),
      members: {
        create: [
          { userId: aria.id, lastReadAt: ago(12 * MINUTE) },
          { userId: noah.id, lastReadAt: ago(5 * MINUTE) },
        ],
      },
      messages: {
        create: [
          {
            senderId: aria.id,
            body: encryptText("Noah! Did you see the new photos from the coast trip?"),
            status: "read",
            readAt: ago(61 * MINUTE),
            createdAt: ago(62 * MINUTE),
          },
          {
            senderId: noah.id,
            body: encryptText("Just opened them. That sunset shot is unreal."),
            status: "read",
            readAt: ago(59 * MINUTE),
            createdAt: ago(60 * MINUTE),
          },
          {
            senderId: aria.id,
            body: encryptText("Right? I almost didn't post it because the colors looked fake."),
            status: "read",
            readAt: ago(57 * MINUTE),
            createdAt: ago(58 * MINUTE),
          },
          {
            senderId: noah.id,
            body: encryptText("They look like a film preset. Leave it."),
            status: "read",
            readAt: ago(55 * MINUTE),
            createdAt: ago(56 * MINUTE),
          },
          {
            senderId: aria.id,
            body: encryptText("Sending you the full set tonight."),
            status: "read",
            readAt: ago(54 * MINUTE),
            createdAt: ago(55 * MINUTE),
          },
          {
            senderId: noah.id,
            body: encryptText("Perfect. I'll pick three for the zine."),
            status: "read",
            readAt: ago(49 * MINUTE),
            createdAt: ago(50 * MINUTE),
          },
          {
            senderId: aria.id,
            body: encryptText("There's one with the dog running through the frame — that's the cover."),
            status: "read",
            readAt: ago(47 * MINUTE),
            createdAt: ago(48 * MINUTE),
          },
          {
            senderId: noah.id,
            body: encryptText("Okay now I'm excited."),
            status: "read",
            readAt: ago(44 * MINUTE),
            createdAt: ago(45 * MINUTE),
          },
          {
            senderId: aria.id,
            body: encryptText("Also, are we still on for coffee Thursday?"),
            status: "read",
            readAt: ago(19 * MINUTE),
            createdAt: ago(20 * MINUTE),
          },
          {
            senderId: noah.id,
            body: encryptText("Yes. 10am at the usual place?"),
            status: "read",
            readAt: ago(17 * MINUTE),
            createdAt: ago(18 * MINUTE),
          },
          {
            senderId: aria.id,
            body: encryptText("Works for me. I'll bring the prints."),
            status: "read",
            readAt: ago(11 * MINUTE),
            createdAt: ago(12 * MINUTE),
          },
          {
            senderId: noah.id,
            body: encryptText("Can't wait. I still can't believe how good that light was."),
            status: "sent",
            createdAt: ago(6 * MINUTE),
          },
        ],
      },
    },
  });

  const mayaConversation = await prisma.conversation.create({
    data: {
      createdAt: ago(45 * DAY),
      updatedAt: ago(42 * MINUTE),
      members: {
        create: [
          { userId: aria.id, lastReadAt: ago(40 * MINUTE) },
          { userId: maya.id, lastReadAt: ago(41 * MINUTE) },
        ],
      },
      messages: {
        create: [
          {
            senderId: maya.id,
            body: encryptText("Your playlist got me through the entire deadline."),
            status: "read",
            readAt: ago(178 * MINUTE),
            createdAt: ago(180 * MINUTE),
          },
          {
            senderId: aria.id,
            body: encryptText("The one with the slow synths?"),
            status: "read",
            readAt: ago(177 * MINUTE),
            createdAt: ago(178 * MINUTE),
          },
          {
            senderId: maya.id,
            body: encryptText("That's the one. Track four on repeat."),
            status: "read",
            readAt: ago(175 * MINUTE),
            createdAt: ago(176 * MINUTE),
          },
          {
            senderId: aria.id,
            body: encryptText("I'll send you the extended version later."),
            status: "read",
            readAt: ago(41 * MINUTE),
            createdAt: ago(42 * MINUTE),
          },
        ],
      },
    },
  });

  const leoConversation = await prisma.conversation.create({
    data: {
      createdAt: ago(30 * DAY),
      updatedAt: ago(23 * HOUR),
      members: {
        create: [
          { userId: aria.id, lastReadAt: ago(23.5 * HOUR) },
          { userId: leo.id, lastReadAt: ago(22 * HOUR) },
        ],
      },
      messages: {
        create: [
          {
            senderId: leo.id,
            body: encryptText("Found that camera shop we talked about. They have the 35mm."),
            status: "read",
            readAt: ago(25.5 * HOUR),
            createdAt: ago(26 * HOUR),
          },
          {
            senderId: aria.id,
            body: encryptText("No way. Is it the one with the dented hood?"),
            status: "read",
            readAt: ago(25 * HOUR),
            createdAt: ago(25 * HOUR),
          },
          {
            senderId: leo.id,
            body: encryptText("Exactly that one. They want €240."),
            status: "read",
            readAt: ago(24 * HOUR),
            createdAt: ago(24.5 * HOUR),
          },
          {
            senderId: aria.id,
            body: encryptText("That's a steal if the glass is clean."),
            status: "read",
            readAt: ago(23.75 * HOUR),
            createdAt: ago(24 * HOUR),
          },
          {
            senderId: leo.id,
            body: encryptText("Want to go look Saturday?"),
            status: "sent",
            createdAt: ago(23 * HOUR),
          },
        ],
      },
    },
  });

  console.log("Creating call history…");

  const calls = [
    {
      callerId: aria.id,
      receiverId: noah.id,
      type: "video",
      status: "ended",
      startedAt: ago(2 * HOUR),
      answeredAt: ago(2 * HOUR - 20_000),
      endedAt: ago(2 * HOUR - 25 * MINUTE),
      duration: 1_480,
    },
    {
      callerId: noah.id,
      receiverId: aria.id,
      type: "voice",
      status: "ended",
      startedAt: ago(5 * HOUR),
      answeredAt: ago(5 * HOUR - 15_000),
      endedAt: ago(5 * HOUR - 22 * MINUTE),
      duration: 1_305,
    },
    {
      callerId: maya.id,
      receiverId: aria.id,
      type: "voice",
      status: "missed",
      startedAt: ago(26 * HOUR),
      answeredAt: null,
      endedAt: ago(26 * HOUR - 45_000),
      duration: 0,
    },
    {
      callerId: aria.id,
      receiverId: maya.id,
      type: "video",
      status: "ended",
      startedAt: ago(2 * DAY),
      answeredAt: ago(2 * DAY - 18_000),
      endedAt: ago(2 * DAY - 11 * MINUTE),
      duration: 642,
    },
    {
      callerId: aria.id,
      receiverId: leo.id,
      type: "voice",
      status: "missed",
      startedAt: ago(3 * DAY),
      answeredAt: null,
      endedAt: ago(3 * DAY - 45_000),
      duration: 0,
    },
    {
      callerId: leo.id,
      receiverId: aria.id,
      type: "video",
      status: "declined",
      startedAt: ago(4 * DAY),
      answeredAt: null,
      endedAt: ago(4 * DAY - 10_000),
      duration: 0,
    },
    {
      callerId: noah.id,
      receiverId: aria.id,
      type: "video",
      status: "ended",
      startedAt: ago(6 * DAY),
      answeredAt: ago(6 * DAY - 22_000),
      endedAt: ago(6 * DAY - 48 * MINUTE),
      duration: 2_865,
    },
  ];

  for (const call of calls) {
    await prisma.callLog.create({
      data: {
        ...call,
        participants: {
          create: [
            {
              userId: call.callerId,
              joinedAt: call.startedAt,
              leftAt: call.endedAt ?? call.startedAt,
            },
            ...(call.answeredAt
              ? [
                  {
                    userId: call.receiverId,
                    joinedAt: call.answeredAt,
                    leftAt: call.endedAt ?? call.answeredAt,
                  },
                ]
              : []),
          ],
        },
      },
    });
  }

  console.log("\nSeed complete.");
  console.log(
    [
      "",
      "Demo accounts (password for all: demo1234)",
      "  aria    — main account, has unread messages",
      "  noah",
      "  maya",
      "  leo",
      "  sofia   — has a pending request to Aria",
      "  jules",
      "",
      `Conversations: ${[noahConversation, mayaConversation, leoConversation].length}`,
      `Call records:  ${calls.length}`,
      "",
    ].join("\n"),
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
