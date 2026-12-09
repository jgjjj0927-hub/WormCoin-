import "@stdlib/deploy";
import "@stdlib/ownable";

// ============================================================
// WormCoin Jetton — TEP-74 совместимый минтер
// 1 000 000 000 WORM, decimals = 9
// 60% community / 40% team — задаётся в mint-скрипте
// ============================================================

message Mint {
    amount: Int as coins;
    receiver: Address;
}

message ChangeAdmin {
    newAdmin: Address;
}

contract JettonMinter with Deployable, Ownable {
    totalSupply: Int as coins = 0;
    admin: Address;
    content: Cell;
    walletCode: Cell;

    init(admin: Address, content: Cell, walletCode: Cell) {
        self.admin = admin;
        self.content = content;
        self.walletCode = walletCode;
    }

    receive(msg: Mint) {
        self.requireOwner();
        require(context().sender == self.admin, "Only admin can mint");

        let init: StateInit = initOf JettonWallet(self.admin, myAddress(), self.walletCode);
        let walletAddress: Address = contractAddress(init);

        self.totalSupply += msg.amount;

        send(SendParameters{
            to: walletAddress,
            value: 0,
            mode: SendRemainingValue,
            bounce: false,
            body: Mint { amount: msg.amount, receiver: msg.receiver }.toCell()
        });
    }

    receive(msg: ChangeAdmin) {
        self.requireOwner();
        self.admin = msg.newAdmin;
    }

    get fun get_jetton_data(): (Int, Int, Address, Cell, Cell) {
        return (self.totalSupply, 0, self.admin, self.content, self.walletCode);
    }

    get fun get_wallet_address(owner: Address): Address {
        let init: StateInit = initOf JettonWallet(owner, myAddress(), self.walletCode);
        return contractAddress(init);
    }
}

contract JettonWallet with Deployable {
    balance: Int as coins = 0;
    owner: Address;
    minter: Address;
    walletCode: Cell;

    init(owner: Address, minter: Address, walletCode: Cell) {
        self.owner = owner;
        self.minter = minter;
        self.walletCode = walletCode;
    }

    receive(msg: Mint) {
        require(context().sender == self.minter, "Only minter");
        self.balance += msg.amount;
    }

    get fun get_wallet_data(): (Int, Address, Address, Cell) {
        return (self.balance, self.owner, self.minter, self.walletCode);
    }
}
