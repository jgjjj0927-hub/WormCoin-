import { Blockchain, SandboxContract, TreasuryContract } from '@ton/sandbox';
import { toNano, beginCell } from '@ton/core';
import { JettonMinter } from '../build/JettonMinter_JettonMinter';
import '@ton/test-utils';

describe('WormCoin', () => {
    let blockchain: Blockchain;
    let admin: SandboxContract<TreasuryContract>;
    let minter: SandboxContract<JettonMinter>;

    beforeEach(async () => {
        blockchain = await Blockchain.create();
        admin = await blockchain.treasury('admin');

        const content = beginCell().storeUint(1, 8).storeStringTail('https://example.com/meta.json').endCell();
        const walletCode = beginCell().endCell();

        minter = blockchain.openContract(
            await JettonMinter.fromInit(admin.address, content, walletCode)
        );

        const deployResult = await minter.send(
            admin.getSender(),
            { $$type: 'Deploy', queryId: 0n },
            { value: toNano('0.05') }
        );

        expect(deployResult.transactions).toHaveTransaction({
            from: admin.address,
            to: minter.address,
            deploy: true,
            success: true,
        });
    });

    it('deploy and initial supply is 0', async () => {
        const data = await minter.getGetJettonData();
        expect(data.totalSupply).toBe(0n);
    });

    it('admin can mint', async () => {
        const result = await minter.send(
            admin.getSender(),
            {
                $$type: 'Mint',
                amount: 600_000_000n * 10n ** 9n,
                receiver: admin.address,
            },
            { value: toNano('0.1') }
        );

        expect(result.transactions).toHaveTransaction({
            from: admin.address,
            to: minter.address,
            success: true,
        });

        const data = await minter.getGetJettonData();
        expect(data.totalSupply).toBe(600_000_000n * 10n ** 9n);
    });
});
