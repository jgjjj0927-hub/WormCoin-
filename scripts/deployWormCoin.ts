import { toNano, beginCell } from '@ton/core';
import { JettonMinter } from '../build/JettonMinter_JettonMinter';
import { compile, NetworkProvider } from '@ton/blueprint';

export async function run(provider: NetworkProvider) {
    const sender = provider.sender();
    if (!sender.address) {
        throw new Error('Кошелёк не подключён. Убедись, что выбрал wallet в Blueprint.');
    }

    const admin = sender.address;

    // metadata как off-chain JSON — ссылка на metadata.json в репо
    const metadataUrl = 'https://raw.githubusercontent.com/REPLACE_ME/wormcoin/main/metadata.json';

    const content = beginCell()
        .storeUint(1, 8) // off-chain content
        .storeStringTail(metadataUrl)
        .endCell();

    const walletCode = await compile('JettonWallet');

    const minter = provider.open(
        await JettonMinter.fromInit(admin, content, walletCode)
    );

    await minter.send(
        sender,
        { $$type: 'Deploy', queryId: 0n },
        { value: toNano('0.05') }
    );

    console.log('========================================');
    console.log('WormCoin minter deployed!');
    console.log('Admin:  ', admin.toString());
    console.log('Minter: ', minter.address.toString());
    console.log('========================================');
    console.log('Скопируй Minter-адрес — он нужен для mint.');
}
