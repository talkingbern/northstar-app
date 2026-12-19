package com.northstar.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.os.Bundle;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.List;
import java.util.Locale;

/** Home screen widget: today's habits and how many are done. Tapping it opens the app. */
public class TodayWidget extends AppWidgetProvider {
    private static final String PREFS = "northstar_widget";
    private static final String DATA = "data";

    static void saveAndRefresh(Context context, String data) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(DATA, data).apply();
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        for (int id : manager.getAppWidgetIds(new ComponentName(context, TodayWidget.class))) draw(context, manager, id);
    }

    // Also runs every 30 minutes, which is how the widget notices a new day
    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        for (int id : ids) draw(context, manager, id);
    }

    @Override
    public void onAppWidgetOptionsChanged(Context context, AppWidgetManager manager, int id, Bundle options) {
        draw(context, manager, id);
    }

    private static void draw(Context context, AppWidgetManager manager, int id) {
        boolean dark = true;
        int total = 0;
        List<JSONObject> open = new ArrayList<>(), done = new ArrayList<>();
        String saved = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(DATA, null);
        boolean hasData = false;
        if (saved != null) {
            try {
                JSONObject data = new JSONObject(saved);
                dark = data.optBoolean("dark", true);
                Calendar now = Calendar.getInstance();
                boolean sameDay = new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(now.getTime()).equals(data.optString("date"));
                int weekday = now.get(Calendar.DAY_OF_WEEK) - 1; // 0 = Sunday, same as the app
                JSONArray habits = data.getJSONArray("habits");
                for (int i = 0; i < habits.length(); i++) {
                    JSONObject habit = habits.getJSONObject(i);
                    if (!isOn(habit.getJSONArray("days"), weekday)) continue;
                    total++;
                    // Ticks belong to the day they were saved on
                    (sameDay && habit.optBoolean("done") ? done : open).add(habit);
                }
                hasData = true;
            } catch (JSONException e) {
                open.clear();
                done.clear();
                total = 0;
            }
        }

        int main = Color.parseColor(dark ? "#EEEDE8" : "#1C1C1A");
        int hint = Color.parseColor(dark ? "#8A8A85" : "#77756E");
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_today);
        views.setInt(R.id.widget_root, "setBackgroundResource", dark ? R.drawable.widget_bg_dark : R.drawable.widget_bg_light);
        views.setTextColor(R.id.widget_title, main);
        views.setTextColor(R.id.widget_count, Color.parseColor(dark ? "#97C459" : "#3B6D11"));
        views.setTextViewText(R.id.widget_count, total == 0 ? "" : done.size() + " of " + total);

        views.removeAllViews(R.id.widget_rows);
        if (!hasData) addRow(context, views, "", hint, "Open Northstar to start", hint);
        else if (total == 0) addRow(context, views, "", hint, "Nothing scheduled today", hint);
        else {
            List<JSONObject> rows = new ArrayList<>(open); // what's left comes first
            rows.addAll(done);
            int room = roomForRows(manager, id);
            int show = rows.size() <= room ? rows.size() : Math.max(1, room - 1);
            for (int i = 0; i < show; i++) {
                JSONObject habit = rows.get(i);
                boolean isDone = i >= open.size();
                addRow(context, views, isDone ? "\u2713" : "\u25CB", parseColor(habit.optString("color"), hint), habit.optString("name"), isDone ? hint : main);
            }
            if (show < rows.size()) addRow(context, views, "", hint, "+" + (rows.size() - show) + " more", hint);
        }

        Intent launch = new Intent(context, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        views.setOnClickPendingIntent(R.id.widget_root, PendingIntent.getActivity(context, 0, launch, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        manager.updateAppWidget(id, views);
    }

    private static boolean isOn(JSONArray days, int weekday) {
        for (int i = 0; i < days.length(); i++) if (days.optInt(i, -1) == weekday) return true;
        return false;
    }

    private static int parseColor(String color, int fallback) {
        try { return Color.parseColor(color); } catch (RuntimeException e) { return fallback; }
    }

    // How many habit rows fit at the widget's current height (about 24dp each, after the title and padding)
    private static int roomForRows(AppWidgetManager manager, int id) {
        int height = manager.getAppWidgetOptions(id).getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 0);
        return height == 0 ? 3 : Math.max(1, (height - 56) / 24);
    }

    private static void addRow(Context context, RemoteViews parent, String mark, int markColor, String text, int textColor) {
        RemoteViews row = new RemoteViews(context.getPackageName(), R.layout.widget_row);
        row.setTextViewText(R.id.row_mark, mark);
        row.setTextColor(R.id.row_mark, markColor);
        row.setTextViewText(R.id.row_name, text);
        row.setTextColor(R.id.row_name, textColor);
        parent.addView(R.id.widget_rows, row);
    }
}
