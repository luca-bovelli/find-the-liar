package expo.modules.variableblur

import android.content.Context
import android.graphics.RenderEffect
import android.graphics.RuntimeShader
import android.os.Build
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.views.ExpoView

// AGSL: per-pixel variable blur over the view's own rendered content.
// Radius ramps with distance into the top/bottom bands (t^2 easing), so
// the blur decays consistently with the tint gradient drawn above it.
// 13 taps (center + two rings) — cheap and smooth for radii up to ~24px.
private const val SHADER_SRC = """
uniform shader content;
uniform float2 uSize;
uniform float uTop;
uniform float uBottom;
uniform float uMax;

half4 blurAt(float2 xy, float r) {
  half4 acc = content.eval(xy) * 0.20;
  float c1 = 0.5 * r;
  acc += content.eval(xy + float2(c1, 0.0)) * 0.085;
  acc += content.eval(xy + float2(-c1, 0.0)) * 0.085;
  acc += content.eval(xy + float2(0.0, c1)) * 0.085;
  acc += content.eval(xy + float2(0.0, -c1)) * 0.085;
  acc += content.eval(xy + float2(0.35 * r, 0.35 * r)) * 0.085;
  acc += content.eval(xy + float2(-0.35 * r, -0.35 * r)) * 0.085;
  acc += content.eval(xy + float2(r, 0.0)) * 0.048;
  acc += content.eval(xy + float2(-r, 0.0)) * 0.048;
  acc += content.eval(xy + float2(0.0, r)) * 0.048;
  acc += content.eval(xy + float2(0.0, -r)) * 0.048;
  acc += content.eval(xy + float2(0.7 * r, -0.7 * r)) * 0.048;
  acc += content.eval(xy + float2(-0.7 * r, 0.7 * r)) * 0.048;
  return acc;
}

half4 main(float2 xy) {
  float t = 0.0;
  if (uTop > 0.5 && xy.y < uTop) {
    t = 1.0 - xy.y / uTop;
  } else if (uBottom > 0.5 && xy.y > uSize.y - uBottom) {
    t = (xy.y - (uSize.y - uBottom)) / uBottom;
  }
  if (t <= 0.0) {
    return content.eval(xy);
  }
  float r = uMax * t * t;
  if (r < 0.4) {
    return content.eval(xy);
  }
  return blurAt(xy, r);
}
"""

class VariableBlurView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  var topHeightDp = 0f
    set(value) {
      field = value
      applyEffect()
    }
  var bottomHeightDp = 0f
    set(value) {
      field = value
      applyEffect()
    }
  var maxRadiusDp = 20f
    set(value) {
      field = value
      applyEffect()
    }

  override fun onSizeChanged(w: Int, h: Int, oldw: Int, oldh: Int) {
    super.onSizeChanged(w, h, oldw, oldh)
    applyEffect()
  }

  private fun applyEffect() {
    if (Build.VERSION.SDK_INT < 33 || width == 0 || height == 0) {
      return
    }
    val density = resources.displayMetrics.density
    val shader = RuntimeShader(SHADER_SRC)
    shader.setFloatUniform("uSize", width.toFloat(), height.toFloat())
    shader.setFloatUniform("uTop", topHeightDp * density)
    shader.setFloatUniform("uBottom", bottomHeightDp * density)
    shader.setFloatUniform("uMax", maxRadiusDp * density)
    setRenderEffect(RenderEffect.createRuntimeShaderEffect(shader, "content"))
  }
}

class VariableBlurModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("VariableBlur")

    View(VariableBlurView::class) {
      Prop("topHeight") { view: VariableBlurView, value: Float ->
        view.topHeightDp = value
      }
      Prop("bottomHeight") { view: VariableBlurView, value: Float ->
        view.bottomHeightDp = value
      }
      Prop("maxRadius") { view: VariableBlurView, value: Float ->
        view.maxRadiusDp = value
      }
    }
  }
}
