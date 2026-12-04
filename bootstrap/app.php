<?php

use App\Http\Middleware\EnsureCompanyCanInvite;
use App\Http\Middleware\EnsureCompanyMember;
use App\Http\Middleware\EnsureCompanyOwner;
use App\Http\Middleware\EnsureCompanyStaff;
use App\Http\Middleware\EnsureUserIsAdmin;
use App\Http\Middleware\HandleInertiaRequests;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Middleware\AddLinkHeadersForPreloadedAssets;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware) {
        $middleware->trustProxies(at: '*');

        $middleware->web(append: [
            HandleInertiaRequests::class,
            AddLinkHeadersForPreloadedAssets::class,
        ]);

        $middleware->alias([
            'admin' => EnsureUserIsAdmin::class,
            'company.member' => EnsureCompanyMember::class,
            'company.staff' => EnsureCompanyStaff::class,
            'company.invite' => EnsureCompanyCanInvite::class,
            'company.owner' => EnsureCompanyOwner::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions) {
        //
    })->create();
