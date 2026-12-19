package com.eldara.elshalla;

import android.content.Context;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.ClipDrawable;
import android.graphics.drawable.Drawable;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.LayerDrawable;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.ScrollView;
import android.widget.TextView;
import java.util.Locale;

/** Full-screen, non-skippable update gate shown before the game is opened. */
public final class UpdateScreen extends FrameLayout {
    private final TextView title;
    private final TextView subtitle;
    private final TextView versions;
    private final TextView status;
    private final TextView percent;
    private final TextView megabytes;
    private final ProgressBar progress;
    private final TextView installButton;
    private final TextView retryButton;
    private long currentBytes;
    private long totalBytes;
    private int currentVersion;

    public UpdateScreen(Context context, int currentVersion) {
        super(context);
        setFocusableInTouchMode(true);
        setBackground(new GradientDrawable(GradientDrawable.Orientation.TL_BR,
                new int[]{0xFF080D20, 0xFF17152E, 0xFF101B32}));

        View glowTop = new View(context);
        GradientDrawable glowA = new GradientDrawable();
        glowA.setShape(GradientDrawable.OVAL);
        glowA.setGradientType(GradientDrawable.RADIAL_GRADIENT);
        glowA.setGradientRadius(dp(190));
        glowA.setColors(new int[]{0x664A63F2, 0x004A63F2});
        glowTop.setBackground(glowA);
        FrameLayout.LayoutParams glowTopLp = new FrameLayout.LayoutParams(dp(300), dp(300), Gravity.TOP | Gravity.END);
        glowTopLp.setMargins(0, dp(-120), dp(-100), 0);
        addView(glowTop, glowTopLp);

        View glowBottom = new View(context);
        GradientDrawable glowB = new GradientDrawable();
        glowB.setShape(GradientDrawable.OVAL);
        glowB.setGradientType(GradientDrawable.RADIAL_GRADIENT);
        glowB.setGradientRadius(dp(180));
        glowB.setColors(new int[]{0x5542209B, 0x0042209B});
        glowBottom.setBackground(glowB);
        FrameLayout.LayoutParams glowBottomLp = new FrameLayout.LayoutParams(dp(300), dp(300), Gravity.BOTTOM | Gravity.START);
        glowBottomLp.setMargins(dp(-120), 0, 0, dp(-140));
        addView(glowBottom, glowBottomLp);

        ScrollView scroll = new ScrollView(context);
        scroll.setFillViewport(true);
        scroll.setClipToPadding(false);
        scroll.setPadding(dp(20), dp(18), dp(20), dp(18));
        FrameLayout.LayoutParams scrollLp = new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT);
        addView(scroll, scrollLp);

        LinearLayout center = new LinearLayout(context);
        center.setGravity(Gravity.CENTER);
        center.setOrientation(LinearLayout.VERTICAL);
        scroll.addView(center, new ScrollView.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT));

        LinearLayout card = new LinearLayout(context);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setGravity(Gravity.CENTER_HORIZONTAL);
        card.setPadding(dp(24), dp(26), dp(24), dp(24));
        GradientDrawable cardBg = new GradientDrawable(GradientDrawable.Orientation.TL_BR,
                new int[]{0xF01B2238, 0xF01A1B31});
        cardBg.setCornerRadius(dp(28));
        cardBg.setStroke(dp(1), 0x664A75D9);
        card.setBackground(cardBg);
        card.setElevation(dp(12));
        int cardWidth = Math.min(getResources().getDisplayMetrics().widthPixels - dp(40), dp(470));
        LinearLayout.LayoutParams cardLp = new LinearLayout.LayoutParams(cardWidth, ViewGroup.LayoutParams.WRAP_CONTENT);
        cardLp.gravity = Gravity.CENTER;
        center.addView(card, cardLp);

        TextView badge = new TextView(context);
        badge.setText("ك");
        badge.setTextColor(Color.WHITE);
        badge.setTextSize(26);
        badge.setTypeface(Typeface.DEFAULT, Typeface.BOLD);
        badge.setGravity(Gravity.CENTER);
        GradientDrawable badgeBg = new GradientDrawable(GradientDrawable.Orientation.TL_BR,
                new int[]{0xFF37C8F3, 0xFF7864F5, 0xFFB45CE8});
        badgeBg.setShape(GradientDrawable.OVAL);
        badge.setBackground(badgeBg);
        LinearLayout.LayoutParams badgeLp = new LinearLayout.LayoutParams(dp(62), dp(62));
        badgeLp.bottomMargin = dp(18);
        card.addView(badge, badgeLp);

        title = text(context, "تحديث كركبة", 24, 0xFFFFFFFF, true);
        card.addView(title, matchWrap());

        subtitle = text(context, "في نسخة جديدة لازم تتثبت قبل ما تكمل اللعب. التحديث بيتحمّل جوه اللعبة وتثبّته بدوسة واحدة", 14, 0xFFB8C1D8, false);
        subtitle.setGravity(Gravity.CENTER);
        subtitle.setLineSpacing(dp(2), 1f);
        LinearLayout.LayoutParams subLp = matchWrap();
        subLp.topMargin = dp(8);
        card.addView(subtitle, subLp);

        versions = text(context, "", 13, 0xFFE0E7FF, true);
        versions.setGravity(Gravity.CENTER);
        versions.setPadding(dp(12), dp(9), dp(12), dp(9));
        GradientDrawable versionBg = solid(0xFF252B45, dp(14));
        versionBg.setStroke(dp(1), 0x554F6FA8);
        versions.setBackground(versionBg);
        LinearLayout.LayoutParams versionLp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT,
                ViewGroup.LayoutParams.WRAP_CONTENT);
        versionLp.topMargin = dp(18);
        versionLp.bottomMargin = dp(20);
        card.addView(versions, versionLp);
        setCurrentVersion(currentVersion);

        status = text(context, "بنفحص آخر تحديث...", 14, 0xFFE6EAF6, true);
        status.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams statusLp = matchWrap();
        statusLp.bottomMargin = dp(14);
        card.addView(status, statusLp);

        progress = new ProgressBar(context, null, android.R.attr.progressBarStyleHorizontal);
        progress.setMax(100);
        progress.setProgress(0);
        progress.setIndeterminate(false);
        GradientDrawable track = solid(0xFF11172A, dp(12));
        GradientDrawable fill = new GradientDrawable(GradientDrawable.Orientation.LEFT_RIGHT,
                new int[]{0xFF31D8FF, 0xFF4E9DFF, 0xFF8C6BFF, 0xFFDA77F4});
        fill.setCornerRadius(dp(12));
        ClipDrawable clipped = new ClipDrawable(fill, Gravity.RIGHT, ClipDrawable.HORIZONTAL);
        LayerDrawable bar = new LayerDrawable(new Drawable[]{track, clipped});
        bar.setId(0, android.R.id.background);
        bar.setId(1, android.R.id.progress);
        progress.setProgressDrawable(bar);
        progress.setMinimumHeight(dp(10));
        LinearLayout.LayoutParams progressLp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(11));
        card.addView(progress, progressLp);

        LinearLayout stats = new LinearLayout(context);
        stats.setGravity(Gravity.CENTER_VERTICAL);
        stats.setOrientation(LinearLayout.HORIZONTAL);
        LinearLayout.LayoutParams statsLp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT);
        statsLp.topMargin = dp(12);
        statsLp.bottomMargin = dp(22);
        card.addView(stats, statsLp);

        percent = text(context, "0%", 24, 0xFFFFFFFF, true);
        percent.setGravity(Gravity.CENTER_VERTICAL | Gravity.START);
        stats.addView(percent, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));

        megabytes = text(context, "0.0 / — MB", 12, 0xFFAEB8D0, false);
        megabytes.setGravity(Gravity.CENTER_VERTICAL | Gravity.END);
        stats.addView(megabytes, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));

        installButton = button(context, "تثبيت التحديث", true);
        installButton.setVisibility(View.GONE);
        LinearLayout.LayoutParams installLp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(54));
        installLp.bottomMargin = dp(10);
        card.addView(installButton, installLp);

        retryButton = button(context, "إعادة المحاولة", false);
        retryButton.setVisibility(View.GONE);
        card.addView(retryButton, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(50)));

        TextView foot = text(context, "خليك في الشاشة لحد ما التحديث يكتمل ويتثبت", 12, 0xFF8E9AB5, false);
        foot.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams footLp = matchWrap();
        footLp.topMargin = dp(18);
        card.addView(foot, footLp);
    }

    private TextView text(Context c, String value, int sizeSp, int color, boolean bold) {
        TextView view = new TextView(c);
        view.setText(value);
        view.setTextColor(color);
        view.setTextSize(sizeSp);
        view.setGravity(Gravity.CENTER);
        view.setTextDirection(View.TEXT_DIRECTION_RTL);
        view.setTypeface(Typeface.DEFAULT, bold ? Typeface.BOLD : Typeface.NORMAL);
        return view;
    }

    private TextView button(Context c, String label, boolean primary) {
        TextView view = text(c, label, 16, Color.WHITE, true);
        view.setClickable(true);
        view.setFocusable(true);
        view.setElevation(dp(4));
        GradientDrawable bg = primary
                ? new GradientDrawable(GradientDrawable.Orientation.LEFT_RIGHT,
                        new int[]{0xFF21BDEB, 0xFF6C75FF, 0xFFA85FE6})
                : solid(0xFF252B42, dp(16));
        bg.setCornerRadius(dp(16));
        if (!primary) bg.setStroke(dp(1), 0x665E78B8);
        view.setBackground(bg);
        return view;
    }

    private GradientDrawable solid(int color, int radius) {
        GradientDrawable d = new GradientDrawable();
        d.setColor(color);
        d.setCornerRadius(radius);
        return d;
    }

    private LinearLayout.LayoutParams matchWrap() {
        return new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
    }

    private int dp(float value) {
        return (int) (value * getResources().getDisplayMetrics().density + 0.5f);
    }

    public void setCurrentVersion(int version) {
        currentVersion = version;
        versions.setText("النسخة الحالية  " + version);
    }

    public void setTargetVersion(int version) {
        versions.setText("النسخة الحالية  " + currentVersion + "  ←  النسخة الجديدة  " + version);
    }

    public void setChecking() {
        status.setText("بنفحص آخر تحديث...");
        percent.setText("—");
        megabytes.setText("استنى لحظة");
        progress.setIndeterminate(true);
        installButton.setVisibility(View.GONE);
        retryButton.setVisibility(View.GONE);
    }

    public void setDownloading(long done, long total) {
        currentBytes = Math.max(0, done);
        totalBytes = Math.max(0, total);
        status.setText("بنحمّل التحديث...");
        progress.setIndeterminate(false);
        int p = totalBytes > 0 ? (int) Math.min(99, (currentBytes * 100L) / totalBytes) : 0;
        progress.setProgress(p);
        percent.setText(p + "%");
        megabytes.setText(formatMb(currentBytes) + " / " + (totalBytes > 0 ? formatMb(totalBytes) : "— MB"));
        installButton.setVisibility(View.GONE);
        retryButton.setVisibility(View.GONE);
    }

    public void setReady(long total) {
        currentBytes = Math.max(0, total);
        totalBytes = Math.max(0, total);
        status.setText("التحميل اكتمل، جاهز للتثبيت");
        progress.setIndeterminate(false);
        progress.setProgress(100);
        percent.setText("100%");
        megabytes.setText(formatMb(currentBytes) + " / " + (totalBytes > 0 ? formatMb(totalBytes) : formatMb(currentBytes)));
        retryButton.setVisibility(View.GONE);
        installButton.setVisibility(View.VISIBLE);
    }

    public void setError(String message) {
        status.setText(message);
        progress.setIndeterminate(false);
        retryButton.setVisibility(View.VISIBLE);
        installButton.setVisibility(View.GONE);
    }

    public void setInstallPermissionNeeded() {
        status.setText("اسمح لكركبة بالتثبيت من هذا المصدر، وبعدها ارجع واضغط تثبيت");
        retryButton.setVisibility(View.GONE);
        installButton.setVisibility(View.VISIBLE);
    }

    public void setInstallClickListener(OnClickListener listener) {
        installButton.setOnClickListener(listener);
    }

    public void setRetryClickListener(OnClickListener listener) {
        retryButton.setOnClickListener(listener);
    }

    private String formatMb(long bytes) {
        return String.format(Locale.US, "%.1f MB", bytes / (1024f * 1024f));
    }
}
