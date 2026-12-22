// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {ERC20Burnable} from "@openzeppelin/contracts/token/ERC20/extensions/ERC20Burnable.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

/// @title MemeToken
/// @notice A plain ERC-20 for meme coins, built on OpenZeppelin.
///   - The whole initial supply goes to `owner_`.
///   - `mintable` is fixed at deployment. If false, supply can never grow.
///   - If mintable, only the owner can mint, and the owner can give that power up forever with
///     renounceOwnership().
///   - Holders can always burn their own tokens.
///   - There are no fees, no blacklist, no pause and no hidden owner powers.
/// @dev Deployment may forward native currency to `feeReceiver` in the same transaction, so the
///   platform fee and the deployment succeed or fail together.
contract MemeToken is ERC20, ERC20Burnable, Ownable {
    uint8 private immutable _decimals;
    bool public immutable mintable;

    error FeeTransferFailed();
    error NotMintable();

    constructor(
        string memory name_,
        string memory symbol_,
        uint8 decimals_,
        uint256 initialSupply,
        address owner_,
        bool mintable_,
        address payable feeReceiver
    ) payable ERC20(name_, symbol_) Ownable(owner_) {
        _decimals = decimals_;
        mintable = mintable_;
        _mint(owner_, initialSupply);

        if (msg.value > 0) {
            (bool ok, ) = feeReceiver.call{value: msg.value}("");
            if (!ok) revert FeeTransferFailed();
        }
    }

    function decimals() public view override returns (uint8) {
        return _decimals;
    }

    function mint(address to, uint256 amount) external onlyOwner {
        if (!mintable) revert NotMintable();
        _mint(to, amount);
    }
}
