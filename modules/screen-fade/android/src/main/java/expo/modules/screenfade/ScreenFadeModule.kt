package expo.modules.screenfade

import android.animation.Animator
import android.animation.AnimatorListenerAdapter
import android.animation.ValueAnimator
import android.graphics.Bitmap
import android.graphics.drawable.BitmapDrawable
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.view.PixelCopy
import android.view.View
import expo.modules.kotlin.Promise
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class ScreenFadeModule : Module() {
  private class Cover(val view: View, val drawable: BitmapDrawable) {
    fun remove() = view.overlay.remove(drawable)
  }

  private var cover: Cover? = null

  override fun definition() = ModuleDefinition {
    Name("ScreenFade")

    AsyncFunction("coverAsync") { promise: Promise ->
      coverScreen(promise)
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("revealAsync") { duration: Double ->
      revealScreen(duration.toLong())
    }.runOnQueue(Queues.MAIN)

    OnDestroy {
      val lastCover = cover
      Handler(Looper.getMainLooper()).post { lastCover?.remove() }
    }
  }

  private fun coverScreen(promise: Promise) {
    val window = appContext.currentActivity?.window
    val view = window?.peekDecorView()
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O || view == null || view.width == 0 || view.height == 0) {
      promise.resolve(null)
      return
    }

    try {
      val bitmap = Bitmap.createBitmap(view.width, view.height, Bitmap.Config.ARGB_8888)
      PixelCopy.request(window, bitmap, { result ->
        if (result == PixelCopy.SUCCESS) {
          val drawable = BitmapDrawable(view.resources, bitmap).apply {
            setBounds(0, 0, bitmap.width, bitmap.height)
          }
          view.overlay.add(drawable)
          // 이전 전환이 끝나기 전이면 그 중간 모습까지 함께 캡처되어 자연스럽게 이어진다.
          cover?.remove()
          cover = Cover(view, drawable)
        }
        promise.resolve(null)
      }, Handler(Looper.getMainLooper()))
    } catch (_: IllegalArgumentException) {
      // 앱이 화면에 보이지 않으면 캡처할 수 없다. 전환 효과 없이 진행한다.
      promise.resolve(null)
    }
  }

  private fun revealScreen(duration: Long) {
    val current = cover ?: return
    ValueAnimator.ofInt(255, 0).apply {
      this.duration = duration
      addUpdateListener { current.drawable.alpha = it.animatedValue as Int }
      addListener(object : AnimatorListenerAdapter() {
        override fun onAnimationEnd(animation: Animator) {
          current.remove()
          if (cover === current) {
            cover = null
          }
        }
      })
      start()
    }
  }
}
