package pe.josue.panico;

import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.graphics.Typeface;
import android.os.SystemClock;
import android.view.HapticFeedbackConstants;
import android.view.MotionEvent;
import android.view.View;

/** Botón grande que se activa al mantenerlo presionado, para evitar llamadas accidentales. */
public class HoldButton extends View {
    static final long HOLD_MS = 1000;

    private final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final RectF rect = new RectF();
    private final Path clip = new Path();
    private final float dp;
    private final int color;
    private final int fillColor;
    private final Runnable action;
    private String title = "", number = "", hint = "";
    private boolean immediate;
    private long downAt = -1;

    private final Runnable fire = new Runnable() {
        @Override public void run() {
            if (downAt < 0) return;
            reset();
            performHapticFeedback(HapticFeedbackConstants.LONG_PRESS);
            action.run();
        }
    };

    public HoldButton(Context c, int color, int fillColor, Runnable action) {
        super(c);
        this.color = color;
        this.fillColor = fillColor;
        this.action = action;
        dp = getResources().getDisplayMetrics().density;
        setClickable(true);
        setFocusable(true);
    }

    /** immediate: responde a un toque simple (se usa cuando falta configurar el número). */
    void setContent(String title, String number, String hint, boolean immediate) {
        this.title = title;
        this.number = number;
        this.hint = hint;
        this.immediate = immediate;
        setContentDescription(immediate ? title + ". " + hint : "Llamar a " + title + ", " + number);
        invalidate();
    }

    private void reset() {
        downAt = -1;
        removeCallbacks(fire);
        invalidate();
    }

    @Override public boolean onTouchEvent(MotionEvent e) {
        switch (e.getActionMasked()) {
            case MotionEvent.ACTION_DOWN:
                downAt = SystemClock.uptimeMillis();
                performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY);
                if (!immediate) postDelayed(fire, HOLD_MS);
                invalidate();
                return true;
            case MotionEvent.ACTION_UP:
                boolean wasDown = downAt >= 0;
                reset();
                if (wasDown && immediate) action.run();
                return true;
            case MotionEvent.ACTION_CANCEL:
                reset();
                return true;
            default:
                return true; // mover un poco el dedo no cancela
        }
    }

    /** Lo usan TalkBack y teclados, que no pueden mantener presionado. */
    @Override public boolean performClick() {
        super.performClick();
        action.run();
        return true;
    }

    @Override protected void onDetachedFromWindow() {
        reset();
        super.onDetachedFromWindow();
    }

    @Override protected void onDraw(Canvas canvas) {
        float w = getWidth(), h = getHeight(), r = 28 * dp;
        rect.set(0, 0, w, h);
        paint.setColor(color);
        canvas.drawRoundRect(rect, r, r, paint);

        boolean holding = downAt >= 0 && !immediate;
        if (holding) {
            float p = Math.min(1f, (SystemClock.uptimeMillis() - downAt) / (float) HOLD_MS);
            clip.reset();
            clip.addRoundRect(rect, r, r, Path.Direction.CW);
            canvas.save();
            canvas.clipPath(clip);
            paint.setColor(fillColor);
            canvas.drawRect(0, 0, w * p, h, paint);
            canvas.restore();
            postInvalidateOnAnimation();
        }

        paint.setColor(0xFFFFFFFF);
        paint.setTextAlign(Paint.Align.CENTER);
        float cy = h / 2f;
        text(canvas, title, 38 * dp, cy - 16 * dp, w, true);
        text(canvas, number, 24 * dp, cy + 22 * dp, w, false);
        text(canvas, holding ? "No sueltes…" : hint, 17 * dp, cy + 56 * dp, w, false);
    }

    private void text(Canvas c, String s, float size, float y, float w, boolean bold) {
        paint.setTypeface(bold ? Typeface.DEFAULT_BOLD : Typeface.DEFAULT);
        paint.setTextSize(size);
        float max = w - 32 * dp, tw = paint.measureText(s);
        if (tw > max) paint.setTextSize(size * max / tw);
        c.drawText(s, w / 2f, y, paint);
    }
}
