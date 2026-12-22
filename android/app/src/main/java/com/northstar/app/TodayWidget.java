package com.northstar.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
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

/** Home screen widget with two tabs, Habits and Tasks. Tapping anywhere else opens the app. */
public class TodayWidget extends AppWidgetProvider {
    private static final String PREFS = "northstar_widget";
    private static final String DATA = "data";
    private static final String TASKS_TAB = "tasks_tab_";
    private static final String SHOW_TAB = "com.northstar.app.SHOW_TAB";

    static void saveAndRefresh(Context context, String data) {
        prefs(context).edit().putString(DATA, data).apply();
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

    @Override
    public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        if (!SHOW_TAB.equals(intent.getAction())) return;
        int id = intent.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID);
        if (id == AppWidgetManager.INVALID_APPWIDGET_ID) return;
        prefs(context).edit().putBoolean(TASKS_TAB + id, intent.getBooleanExtra(TASKS_TAB, false)).apply();
        draw(context, AppWidgetManager.getInstance(context), id);
    }

    @Override
    public void onDeleted(Context context, int[] ids) {
        SharedPreferences.Editor edit = prefs(context).edit();
        for (int id : ids) edit.remove(TASKS_TAB + id);
        edit.apply();
    }

    private static SharedPreferences prefs(Context context) { return context.getSharedPreferences(PREFS, Context.MODE_PRIVATE); }

    /** One line in the widget. */
    private static class Row {
        final String name, color;
        final boolean late;
        Row(String name, String color, boolean late) { this.name = name; this.color = color; this.late = late; }
    }

    private static void draw(Context context, AppWidgetManager manager, int id) {
        boolean showTasks = prefs(context).getBoolean(TASKS_TAB + id, false), tasksOnly = false;
        JSONObject data = null;
        List<Row> open = new ArrayList<>(), done = new ArrayList<>();
        String saved = prefs(context).getString(DATA, null);
        if (saved != null) {
            try {
                data = new JSONObject(saved);
                tasksOnly = "tasks".equals(data.optString("show")); // chosen in the app's Settings
                if (tasksOnly) showTasks = true;
                if (showTasks) readTasks(data, open, done); else readHabits(data, open, done);
            } catch (JSONException e) {
                data = null;
            }
        }

        boolean dark = data == null || data.optBoolean("dark", true);
        int main = Color.parseColor(dark ? "#EEEDE8" : "#1C1C1A");
        int hint = Color.parseColor(dark ? "#8A8A85" : "#77756E");
        int late = Color.parseColor(dark ? "#EF9F27" : "#854F0B");
        int tabOn = dark ? R.drawable.widget_tab_dark : R.drawable.widget_tab_light;
        int total = open.size() + done.size();

        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_today);
        views.setInt(R.id.widget_root, "setBackgroundResource", dark ? R.drawable.widget_bg_dark : R.drawable.widget_bg_light);
        views.setViewVisibility(R.id.widget_tab_habits, tasksOnly ? android.view.View.GONE : android.view.View.VISIBLE);
        views.setInt(R.id.widget_tab_habits, "setBackgroundResource", showTasks ? 0 : tabOn);
        views.setInt(R.id.widget_tab_tasks, "setBackgroundResource", showTasks ? tabOn : 0);
        views.setTextColor(R.id.widget_tab_habits, showTasks ? hint : main);
        views.setTextColor(R.id.widget_tab_tasks, showTasks ? main : hint);
        views.setTextColor(R.id.widget_count, Color.parseColor(dark ? "#97C459" : "#3B6D11"));
        views.setTextViewText(R.id.widget_count, total == 0 ? "" : done.size() + " of " + total);

        views.removeAllViews(R.id.widget_rows);
        if (data == null) addRow(context, views, "", hint, "Open Northstar to start", hint);
        else if (total == 0) addRow(context, views, "", hint, showTasks ? "Nothing due today" : "No habits today", hint);
        else {
            List<Row> rows = new ArrayList<>(open); // what's left comes first
            rows.addAll(done);
            int room = roomForRows(manager, id);
            int show = rows.size() <= room ? rows.size() : Math.max(1, room - 1);
            for (int i = 0; i < show; i++) {
                Row row = rows.get(i);
                boolean isDone = i >= open.size();
                addRow(context, views, isDone ? "\u2713" : "\u25CB", parseColor(row.color, hint), row.name, isDone ? hint : row.late ? late : main);
            }
            if (show < rows.size()) addRow(context, views, "", hint, "+" + (rows.size() - show) + " more", hint);
        }

        Intent launch = new Intent(context, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        views.setOnClickPendingIntent(R.id.widget_root, PendingIntent.getActivity(context, 0, launch, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        views.setOnClickPendingIntent(R.id.widget_tab_habits, tabTap(context, id, false));
        views.setOnClickPendingIntent(R.id.widget_tab_tasks, tabTap(context, id, true));
        manager.updateAppWidget(id, views);
    }

    private static PendingIntent tabTap(Context context, int id, boolean tasks) {
        Intent tap = new Intent(context, TodayWidget.class).setAction(SHOW_TAB)
            .putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id).putExtra(TASKS_TAB, tasks);
        // A different request code per widget and tab, or Android would reuse the first one
        return PendingIntent.getBroadcast(context, id * 2 + (tasks ? 1 : 0), tap, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static String today() { return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Calendar.getInstance().getTime()); }

    private static void readHabits(JSONObject data, List<Row> open, List<Row> done) throws JSONException {
        boolean sameDay = today().equals(data.optString("date")); // ticks belong to the day they were saved on
        int weekday = Calendar.getInstance().get(Calendar.DAY_OF_WEEK) - 1; // 0 = Sunday, same as the app
        JSONArray habits = data.getJSONArray("habits");
        for (int i = 0; i < habits.length(); i++) {
            JSONObject h = habits.getJSONObject(i);
            if (isOn(h.getJSONArray("days"), weekday)) (sameDay && h.optBoolean("done") ? done : open).add(new Row(h.optString("name"), h.optString("color"), false));
        }
    }

    // Tasks that are late or due today, what was finished today, and "X times a week" habits
    private static void readTasks(JSONObject data, List<Row> open, List<Row> done) throws JSONException {
        String today = today();
        boolean sameDay = today.equals(data.optString("date"));
        JSONArray tasks = data.getJSONArray("tasks");
        for (int i = 0; i < tasks.length(); i++) {
            JSONObject t = tasks.getJSONObject(i);
            String due = t.optString("due"); // yyyy-MM-dd, so comparing text compares dates
            if (t.optBoolean("done")) {
                if (sameDay) done.add(new Row(t.optString("name"), t.optString("color"), false));
            } else if (due.compareTo(today) <= 0) open.add(new Row(t.optString("name"), t.optString("color"), due.compareTo(today) < 0));
        }
        JSONArray repeats = data.getJSONArray("repeats");
        for (int i = 0; i < repeats.length(); i++) {
            JSONObject r = repeats.getJSONObject(i);
            int ticks = today.compareTo(r.optString("end")) > 0 ? 0 : r.optInt("ticks"); // a new week or month starts at 0
            int count = r.optInt("count", 1);
            (ticks >= count ? done : open).add(new Row(r.optString("name") + "  " + ticks + "/" + count, r.optString("color"), false));
        }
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
        return height == 0 ? 3 : Math.max(1, (height - 72) / 24);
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
