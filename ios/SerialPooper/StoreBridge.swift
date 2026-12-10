import StoreKit
import WebKit

/// Sells the "Gold Poop" upgrade (a non-consumable in-app purchase) with StoreKit 2.
///
/// The game posts `{ action: "load" | "buy" | "restore" }` to the `store` message handler.
/// Every change is reported back by calling `window.__spStore({ owned, price, state, message })`,
/// where state is "ready", "unavailable", "buying", "pending" or "error".
@MainActor
final class StoreBridge: NSObject, WKScriptMessageHandler {
    static let goldPoopID = "us.davlabs.serialpooper.goldpoop"

    weak var webView: WKWebView?
    private var product: Product?
    private var updates: Task<Void, Never>?

    override init() {
        super.init()
        // Purchases can also complete outside the app (Ask to Buy, refunds, other devices).
        updates = Task { [weak self] in
            for await result in Transaction.updates {
                if case .verified(let transaction) = result { await transaction.finish() }
                await self?.report()
            }
        }
    }

    deinit { updates?.cancel() }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: Any], let action = body["action"] as? String else { return }
        Task {
            switch action {
            case "load": await load()
            case "buy": await buy()
            case "restore": await restore()
            default: break
            }
        }
    }

    private func load() async {
        if product == nil {
            product = try? await Product.products(for: [Self.goldPoopID]).first
        }
        await report(state: product == nil ? "unavailable" : "ready")
    }

    private func buy() async {
        if product == nil { await load() }
        guard let product else { return }
        send(state: "buying", owned: await isOwned())
        do {
            switch try await product.purchase() {
            case .success(.verified(let transaction)):
                await transaction.finish()
                await report(message: "THANK YOU! ENJOY YOUR GOLD")
            case .success(.unverified):
                await report(state: "error", message: "PURCHASE COULD NOT BE VERIFIED")
            case .pending:
                send(state: "pending", owned: await isOwned())
            case .userCancelled:
                await report()
            @unknown default:
                await report()
            }
        } catch {
            await report(state: "error", message: "PURCHASE FAILED - TRY AGAIN")
        }
    }

    private func restore() async {
        send(state: "buying", owned: await isOwned())
        try? await AppStore.sync()
        let owned = await isOwned()
        await report(message: owned ? "PURCHASE RESTORED" : "NO PURCHASE TO RESTORE")
    }

    private func isOwned() async -> Bool {
        for await result in Transaction.currentEntitlements {
            if case .verified(let transaction) = result,
               transaction.productID == Self.goldPoopID,
               transaction.revocationDate == nil {
                return true
            }
        }
        return false
    }

    private func report(state: String? = nil, message: String = "") async {
        let owned = await isOwned()
        send(state: state ?? (product == nil ? "unavailable" : "ready"), owned: owned, message: message)
    }

    private func send(state: String, owned: Bool, message: String = "") {
        // An empty message is left out so a note already on screen stays put.
        var payload: [String: Any] = ["owned": owned, "state": state]
        if !message.isEmpty { payload["message"] = message }
        if let price = product?.displayPrice { payload["price"] = price }
        guard let data = try? JSONSerialization.data(withJSONObject: payload),
              let json = String(data: data, encoding: .utf8) else { return }
        webView?.evaluateJavaScript("window.__spStore && window.__spStore(\(json))")
    }
}
