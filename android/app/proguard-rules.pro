# The JavaScript bridge is called by name from the game page.
-keepclassmembers class com.iamthoufic.qubitquest.MainActivity$Bridge {
    @android.webkit.JavascriptInterface <methods>;
}
