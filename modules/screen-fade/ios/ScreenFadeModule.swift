import ExpoModulesCore
import UIKit

public final class ScreenFadeModule: Module {
  private var cover: UIView?

  public func definition() -> ModuleDefinition {
    Name("ScreenFade")

    AsyncFunction("coverAsync") {
      let window = UIApplication.shared.connectedScenes
        .compactMap { $0 as? UIWindowScene }
        .flatMap(\.windows)
        .first(where: \.isKeyWindow)

      // 이전 전환이 끝나기 전이면 그 중간 모습까지 함께 캡처되어 자연스럽게 이어진다.
      guard let window, let snapshot = window.snapshotView(afterScreenUpdates: false) else {
        return
      }
      snapshot.frame = window.bounds
      snapshot.isUserInteractionEnabled = false
      snapshot.accessibilityElementsHidden = true
      window.addSubview(snapshot)
      self.cover?.removeFromSuperview()
      self.cover = snapshot
    }
    .runOnQueue(.main)

    AsyncFunction("revealAsync") { (duration: Double) in
      guard let cover = self.cover else {
        return
      }
      UIView.animate(
        withDuration: duration / 1000,
        delay: 0,
        options: [.curveEaseInOut, .allowUserInteraction],
        animations: { cover.alpha = 0 },
        completion: { _ in
          cover.removeFromSuperview()
          if self.cover === cover {
            self.cover = nil
          }
        }
      )
    }
    .runOnQueue(.main)

    OnDestroy {
      DispatchQueue.main.async { [cover = self.cover] in
        cover?.removeFromSuperview()
      }
    }
  }
}
