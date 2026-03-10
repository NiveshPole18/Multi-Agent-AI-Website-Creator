import { prisma } from './lib/db';

async function main() {
    try {
        console.log('Testing connection via lib/db...');
        const userCount = await prisma.user.count();
        console.log(`SUCCESS: ${userCount} users found.`);
    } catch (e) {
        console.error('FAILURE:', e);
    } finally {
        await prisma.$disconnect();
    }
}

main();
