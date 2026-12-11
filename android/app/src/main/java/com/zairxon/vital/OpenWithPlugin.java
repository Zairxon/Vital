package com.zairxon.vital;

import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.drawable.Drawable;
import android.net.Uri;
import android.util.Base64;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayOutputStream;
import java.io.File;

/**
 * Открытие файла в выбранном приложении. Список приложений отдаётся в веб-часть,
 * чтобы окно выбора было в стиле Vital, а сам выбор запоминался.
 */
@CapacitorPlugin(name = "OpenWith")
public class OpenWithPlugin extends Plugin {

    private Intent viewIntent(PluginCall call) {
        String path = call.getString("path");
        String mime = call.getString("mime", "application/octet-stream");
        File file = new File(Uri.parse(path).getPath());
        Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", file);
        Intent intent = new Intent(Intent.ACTION_VIEW);
        intent.setDataAndType(uri, mime);
        intent.setFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        return intent;
    }

    @PluginMethod
    public void listApps(PluginCall call) {
        try {
            PackageManager pm = getContext().getPackageManager();
            JSArray apps = new JSArray();
            for (ResolveInfo info : pm.queryIntentActivities(viewIntent(call), PackageManager.MATCH_DEFAULT_ONLY)) {
                if (info.activityInfo.packageName.equals(getContext().getPackageName())) continue;
                JSObject app = new JSObject();
                app.put("id", info.activityInfo.packageName + "/" + info.activityInfo.name);
                app.put("label", info.loadLabel(pm).toString());
                app.put("icon", iconOf(info.loadIcon(pm)));
                apps.put(app);
            }
            JSObject result = new JSObject();
            result.put("apps", apps);
            call.resolve(result);
        } catch (Exception e) {
            call.reject(e.getMessage(), e);
        }
    }

    @PluginMethod
    public void openWith(PluginCall call) {
        try {
            String[] id = call.getString("appId", "").split("/", 2);
            Intent intent = viewIntent(call);
            intent.setClassName(id[0], id[1]);
            getActivity().startActivity(intent);
            call.resolve();
        } catch (Exception e) {
            call.reject(e.getMessage(), e);
        }
    }

    private String iconOf(Drawable drawable) {
        Bitmap bitmap = Bitmap.createBitmap(96, 96, Bitmap.Config.ARGB_8888);
        Canvas canvas = new Canvas(bitmap);
        drawable.setBounds(0, 0, 96, 96);
        drawable.draw(canvas);
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        bitmap.compress(Bitmap.CompressFormat.PNG, 100, out);
        return "data:image/png;base64," + Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP);
    }
}
