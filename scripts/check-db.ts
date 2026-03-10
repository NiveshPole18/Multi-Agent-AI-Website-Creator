import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    try {
        const userCount = await prisma.user.count();
        console.log(`TOTAL_USERS: ${userCount}`);
        if (userCount > 0) {
            const users = await prisma.user.findMany({ select: { email: true, username: true } });
            console.log('USERS:', JSON.stringify(users));
        }
    } catch (e) {
        console.error('DB_ERROR:', e);
    } finally {
        await prisma.$disconnect();
    }
}

main();
